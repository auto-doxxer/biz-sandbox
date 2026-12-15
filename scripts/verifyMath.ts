import rawScenarioData from '../src/data/scenarios.json' with { type: 'json' };
import { createInitialState, stepMonth } from '../src/engine/simulation.ts';
import type { GameState, MacroScenario, PlayerDecision } from '../src/types/game.ts';

const SCENARIO = rawScenarioData as MacroScenario;
const MONTHS = SCENARIO.months;

interface TestResult {
  name: string;
  passed: boolean;
  details: string;
}

const results: TestResult[] = [];

function recordTest(name: string, passed: boolean, details: string): void {
  results.push({ name, passed, details });
  const badge = passed ? 'PASS' : 'FAIL';
  console.log(`[${badge}] ${name}`);
  console.log(`       ${details}`);
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

function approxEqual(a: number, b: number, tolerance = 0.02): boolean {
  return Math.abs(a - b) <= tolerance;
}

function assertFiniteInvariants(state: GameState, context: string): string | null {
  const numericChecks: Array<[string, number]> = [
    ['cash', state.cash],
    ['inventory', state.inventory],
    ['inTransitInventory', state.inTransitInventory],
    ['debt', state.debt],
    ['creditLimit', state.creditLimit],
    ['reputation', state.reputation],
    ['fixedCost', state.fixedCost],
    ['unitCost', state.unitCost],
    ['marketReferencePrice', state.marketReferencePrice],
    ['cdBenchmarkValue', state.cdBenchmarkValue],
  ];

  for (const [field, val] of numericChecks) {
    if (!Number.isFinite(val)) {
      return `${context}: ${field} is not finite (${val})`;
    }
  }

  if (state.inventory < 0) return `${context}: inventory < 0 (${state.inventory})`;
  if (state.inTransitInventory < 0) {
    return `${context}: inTransitInventory < 0 (${state.inTransitInventory})`;
  }
  if (state.debt < 0) return `${context}: debt < 0 (${state.debt})`;
  if (state.reputation < 0 || state.reputation > 100) {
    return `${context}: reputation out of [0, 100] (${state.reputation})`;
  }
  return null;
}

console.log('================================================================================');
console.log('BUSINESS SURVIVAL SANDBOX — AUTOMATED MATH & ACCOUNTING VERIFICATION');
console.log(`Scenario: ${SCENARIO.label} (${MONTHS.length} months)`);
console.log('================================================================================\n');

// -----------------------------------------------------------------------------
// 1. ACCOUNTING CONSERVATION CHECK (24 months with borrowing + repayment)
// -----------------------------------------------------------------------------
{
  let state = createInitialState('learner', 1);
  let cashConservationOk = true;
  let invConservationOk = true;
  let maxCashDiff = 0;
  let maxInvDiff = 0;
  let failureDetail = '';

  for (const macro of MONTHS) {
    if (state.isGameOver) break;

    const prevCash = state.cash;
    const prevDebt = state.debt;
    const prevInv = state.inventory;
    const prevInTransit = state.inTransitInventory;

    // Include borrowing in M3 and repayment in M8 to verify loan cashflows too.
    let loanDelta = 0;
    if (macro.month === 3) loanDelta = 8_000;
    if (macro.month === 8) loanDelta = -4_000;

    const decision: PlayerDecision = {
      price: Math.round(state.marketReferencePrice * 1.04 * 100) / 100,
      orderQty: 5_200,
      marketingBudget: 600,
      loanDelta,
    };

    const next = stepMonth(state, decision, macro);
    const rec = next.history[next.history.length - 1];

    const actualLoanNetCash = rec.endingDebt - prevDebt;
    const cashInflows = rec.revenue + Math.max(0, actualLoanNetCash);
    const orderCashOutflow = roundMoney(rec.decision.orderQty * rec.unitCost);
    const loanRepaymentOutflow = Math.abs(Math.min(0, actualLoanNetCash));
    const cashOutflows =
      orderCashOutflow +
      rec.operatingExpenses +
      rec.interestExpense +
      loanRepaymentOutflow;

    const expectedEndingCash = roundMoney(prevCash + cashInflows - cashOutflows);
    const cashDiff = Math.abs(rec.endingCash - expectedEndingCash);
    maxCashDiff = Math.max(maxCashDiff, cashDiff);

    if (!approxEqual(rec.endingCash, expectedEndingCash, 0.02)) {
      cashConservationOk = false;
      failureDetail =
        `Month ${rec.month}: endingCash=${rec.endingCash} vs expected=${expectedEndingCash} ` +
        `(diff=${cashDiff.toFixed(4)})`;
      break;
    }

    const expectedEndingInv = prevInv + prevInTransit - rec.unitsSold;
    const invDiff = Math.abs(rec.endingInventory - expectedEndingInv);
    maxInvDiff = Math.max(maxInvDiff, invDiff);

    if (rec.endingInventory !== expectedEndingInv) {
      invConservationOk = false;
      failureDetail =
        `Month ${rec.month}: endingInventory=${rec.endingInventory} vs expected=${expectedEndingInv}`;
      break;
    }

    state = next;
  }

  recordTest(
    '1A. Accounting Conservation — Cash Flow (No COGS Double-Counting)',
    cashConservationOk && state.history.length === 24,
    cashConservationOk
      ? `Verified across ${state.history.length}/24 months (incl. borrow M3 & repay M8). Max rounding diff = $${maxCashDiff.toFixed(4)}.`
      : failureDetail,
  );

  recordTest(
    '1B. Accounting Conservation — Inventory Balance',
    invConservationOk && state.history.length === 24,
    invConservationOk
      ? `Verified endingInventory === prevInventory + prevInTransit - unitsSold across ${state.history.length}/24 months (max diff = ${maxInvDiff}).`
      : failureDetail,
  );
}

// -----------------------------------------------------------------------------
// 2. RATE & FORMULA CHECK
// -----------------------------------------------------------------------------
{
  let state = createInitialState('learner', 1);
  let interestFormulaOk = true;
  let maxInterestDiff = 0;
  let interestFailDetail = '';

  let unitCostFormulaOk = true;
  let maxMonthlyUnitCostJumpPct = 0;
  let unitCostFailDetail = '';

  for (const macro of MONTHS) {
    const prevUnitCost = state.unitCost;
    const decision: PlayerDecision = {
      price: 5.5,
      orderQty: 5_000,
      marketingBudget: 500,
      // Borrow $5,000 in Month 1 so debt > 0 throughout all 24 months.
      loanDelta: macro.month === 1 ? 5_000 : 0,
    };

    const next = stepMonth(state, decision, macro);
    const rec = next.history[next.history.length - 1];

    const expectedInterest = roundMoney(
      rec.endingDebt * (macro.primeRate / 100 / 12),
    );
    const interestDiff = Math.abs(rec.interestExpense - expectedInterest);
    maxInterestDiff = Math.max(maxInterestDiff, interestDiff);

    if (!approxEqual(rec.interestExpense, expectedInterest, 0.01)) {
      interestFormulaOk = false;
      interestFailDetail =
        `Month ${rec.month}: interestExpense=${rec.interestExpense} vs expected=${expectedInterest} ` +
        `(debt=${rec.endingDebt}, primeRate=${macro.primeRate}%)`;
      break;
    }

    const monthlyJumpPct = Math.abs((rec.unitCost / prevUnitCost - 1) * 100);
    maxMonthlyUnitCostJumpPct = Math.max(maxMonthlyUnitCostJumpPct, monthlyJumpPct);
    if (monthlyJumpPct > 5.0 || rec.unitCost > 3.0) {
      unitCostFormulaOk = false;
      unitCostFailDetail =
        `Month ${rec.month}: abnormal unitCost=${rec.unitCost} (prev=${prevUnitCost}, jump=${monthlyJumpPct.toFixed(2)}%)`;
      break;
    }

    state = next;
  }

  const startUnitCost = createInitialState('learner', 1).unitCost;
  const endUnitCost = state.unitCost;
  const cumulativeGrowthPct = ((endUnitCost / startUnitCost - 1) * 100).toFixed(2);

  recordTest(
    '2A. Rate Check — Monthly Debt Interest = debt * (primeRate / 100 / 12)',
    interestFormulaOk,
    interestFormulaOk
      ? `Exact match across 24 months as Prime Rate rose 3.25% -> 8.25% (max diff = $${maxInterestDiff.toFixed(4)}).`
      : interestFailDetail,
  );

  recordTest(
    '2B. Formula Check — unitCost Uses MoM Rates (No YoY Inflation Compounding Bug)',
    unitCostFormulaOk,
    unitCostFormulaOk
      ? `unitCost moved smoothly $${startUnitCost.toFixed(2)} -> $${endUnitCost.toFixed(2)} (${cumulativeGrowthPct}% over 24 mo; max monthly delta ${maxMonthlyUnitCostJumpPct.toFixed(2)}%).`
      : unitCostFailDetail,
  );
}

// -----------------------------------------------------------------------------
// 3. SENSITIVITY TESTS (CETERIS PARIBUS)
// -----------------------------------------------------------------------------
{
  const m1 = MONTHS[0];
  const m2 = MONTHS[1];
  const baseState = createInitialState('learner', 1);

  // (a) Price Elasticity: higher price -> strictly lower demand
  const prices = [4.5, 5.5, 7.0, 9.0];
  const demandsByPrice = prices.map((price) => {
    const next = stepMonth(
      baseState,
      { price, orderQty: 5_000, marketingBudget: 500, loanDelta: 0 },
      m1,
    );
    return next.history[0].demand;
  });
  const priceStrictlyDecreasing = demandsByPrice.every(
    (d, i) => i === 0 || d < demandsByPrice[i - 1],
  );
  recordTest(
    '3A. Sensitivity (Ceteris Paribus) — Higher Price Lowers Demand',
    priceStrictlyDecreasing,
    `Prices [$${prices.join(', $')}] -> Demands [${demandsByPrice.join(', ')}].`,
  );

  // (b) 1-Month Time Delay: orderQty = 0 affects Month 2 available stock, NOT Month 1
  const m1WithOrder = stepMonth(
    baseState,
    { price: 5.5, orderQty: 4_000, marketingBudget: 500, loanDelta: 0 },
    m1,
  );
  const m1ZeroOrder = stepMonth(
    baseState,
    { price: 5.5, orderQty: 0, marketingBudget: 500, loanDelta: 0 },
    m1,
  );
  const sameM1Sales =
    m1WithOrder.history[0].unitsSold === m1ZeroOrder.history[0].unitsSold &&
    m1WithOrder.inventory === m1ZeroOrder.inventory;

  const m2WithOrder = stepMonth(
    m1WithOrder,
    { price: 5.5, orderQty: 4_000, marketingBudget: 500, loanDelta: 0 },
    m2,
  );
  const m2ZeroOrder = stepMonth(
    m1ZeroOrder,
    { price: 5.5, orderQty: 4_000, marketingBudget: 500, loanDelta: 0 },
    m2,
  );
  const m2AvailWithOrder =
    m2WithOrder.history[1].unitsSold + m2WithOrder.inventory;
  const m2AvailZeroOrder =
    m2ZeroOrder.history[1].unitsSold + m2ZeroOrder.inventory;
  const delayVerified = sameM1Sales && m2AvailWithOrder - m2AvailZeroOrder === 4_000;

  recordTest(
    '3B. Sensitivity (Ceteris Paribus) — 1-Month Inventory Lead-Time Delay',
    delayVerified,
    `M1 sales identical (${m1WithOrder.history[0].unitsSold} vs ${m1ZeroOrder.history[0].unitsSold}); ` +
      `M2 available stock differs by exactly ${m2AvailWithOrder - m2AvailZeroOrder} units.`,
  );

  // (c) Stockout Feedback Loop: stockout lowers reputation & suppresses next-month demand
  const healthyM1 = stepMonth(
    baseState,
    { price: 5.5, orderQty: 5_000, marketingBudget: 500, loanDelta: 0 },
    m1,
  );
  const stockedOutBase: GameState = {
    ...baseState,
    inventory: 100,
    inTransitInventory: 0,
  };
  const stockoutM1 = stepMonth(
    stockedOutBase,
    { price: 5.5, orderQty: 5_000, marketingBudget: 500, loanDelta: 0 },
    m1,
  );
  const healthyM2 = stepMonth(
    healthyM1,
    { price: 5.5, orderQty: 5_000, marketingBudget: 500, loanDelta: 0 },
    m2,
  );
  const stockoutM2 = stepMonth(
    stockoutM1,
    { price: 5.5, orderQty: 5_000, marketingBudget: 500, loanDelta: 0 },
    m2,
  );
  const repDropped = stockoutM1.reputation < baseState.reputation;
  const nextMonthDemandLower =
    stockoutM2.history[1].demand < healthyM2.history[1].demand;

  recordTest(
    '3C. Sensitivity (Ceteris Paribus) — Stockout Lowers Reputation & Future Demand',
    repDropped && nextMonthDemandLower,
    `Healthy M1 Rep=${healthyM1.reputation} -> M2 Demand=${healthyM2.history[1].demand}; ` +
      `Stockout M1 Rep=${stockoutM1.reputation} (unmet=${stockoutM1.history[0].unmetDemand}) -> M2 Demand=${stockoutM2.history[1].demand}.`,
  );

  // (d) Marketing Diminishing Returns
  const budgets = [0, 1_000, 2_000, 4_000, 5_000];
  const mktDemands = budgets.map((marketingBudget) => {
    const next = stepMonth(
      baseState,
      { price: 5.5, orderQty: 5_000, marketingBudget, loanDelta: 0 },
      m1,
    );
    return next.history[0].demand;
  });
  const lift0to1k = mktDemands[1] - mktDemands[0];
  const lift1kto2k = mktDemands[2] - mktDemands[1];
  const lift4kto5k = mktDemands[4] - mktDemands[3];
  const diminishingOk = lift0to1k > lift1kto2k && lift1kto2k > lift4kto5k && lift4kto5k > 0;

  recordTest(
    '3D. Sensitivity (Ceteris Paribus) — Marketing Diminishing Returns',
    diminishingOk,
    `Marginal demand per +$1k: $0->$1k: +${lift0to1k} cups, $1k->$2k: +${lift1kto2k} cups, $4k->$5k: +${lift4kto5k} cups.`,
  );
}

// -----------------------------------------------------------------------------
// 4. EDGE-CASE TESTS
// -----------------------------------------------------------------------------
{
  const m1 = MONTHS[0];
  const baseState = createInitialState('learner', 1);

  // (a) Extreme prices: $0.50 and $100.00
  const lowPriceState = stepMonth(
    baseState,
    { price: 0.5, orderQty: 5_000, marketingBudget: 0, loanDelta: 0 },
    m1,
  );
  const highPriceState = stepMonth(
    baseState,
    { price: 100, orderQty: 5_000, marketingBudget: 0, loanDelta: 0 },
    m1,
  );
  const lowCheck = assertFiniteInvariants(lowPriceState, 'Price $0.50');
  const highCheck = assertFiniteInvariants(highPriceState, 'Price $100.00');

  recordTest(
    '4A. Edge Case — Extreme Prices ($0.50 and $100.00)',
    lowCheck === null && highCheck === null,
    lowCheck ??
      highCheck ??
      `$0.50: demand=${lowPriceState.history[0].demand}, rep=${lowPriceState.reputation}; ` +
        `$100.00: demand=${highPriceState.history[0].demand}, rep=${highPriceState.reputation} (all finite & bounded).`,
  );

  // (b) Over-repayment (repaying > remaining debt)
  const withDebtState: GameState = { ...baseState, debt: 5_000, cash: 50_000 };
  const overRepayState = stepMonth(
    withDebtState,
    { price: 5.5, orderQty: 0, marketingBudget: 0, loanDelta: -999_999 },
    m1,
  );
  const overRepayCheck = assertFiniteInvariants(overRepayState, 'Over-repay');
  const overRepayOk =
    overRepayCheck === null &&
    overRepayState.debt === 0 &&
    overRepayState.history[0].interestExpense === 0;

  recordTest(
    '4B. Edge Case — Repay Debt Exceeding Remaining Debt (-$999,999 vs $5,000 debt)',
    overRepayOk,
    overRepayCheck ??
      `Ending debt clamped to $${overRepayState.debt}, interest=$${overRepayState.history[0].interestExpense}, cash=$${overRepayState.cash}.`,
  );

  // (c) Over-borrowing (borrowing > creditLimit)
  const overBorrowState = stepMonth(
    baseState,
    { price: 5.5, orderQty: 0, marketingBudget: 0, loanDelta: 999_999 },
    m1,
  );
  const overBorrowCheck = assertFiniteInvariants(overBorrowState, 'Over-borrow');
  const overBorrowOk =
    overBorrowCheck === null &&
    overBorrowState.debt <= overBorrowState.creditLimit &&
    overBorrowState.debt === overBorrowState.creditLimit;

  recordTest(
    '4C. Edge Case — Borrow Exceeding Credit Limit (+$999,999)',
    overBorrowOk,
    overBorrowCheck ??
      `Ending debt capped at creditLimit ($${overBorrowState.debt} / limit $${overBorrowState.creditLimit}).`,
  );
}

// -----------------------------------------------------------------------------
// 5. MONTH-1 AUDIT DUMP (FOR MANUAL CALCULATOR CHECK)
// -----------------------------------------------------------------------------
{
  const m1 = MONTHS[0];
  const initial = createInitialState('learner', 1);
  const m1Decision: PlayerDecision = {
    price: 5.5,
    orderQty: 5_000,
    marketingBudget: 500,
    loanDelta: 0,
  };
  const afterM1 = stepMonth(initial, m1Decision, m1);
  const rec = afterM1.history[0];

  const orderCost = roundMoney(rec.decision.orderQty * rec.unitCost);
  const fixedCostOnly = rec.fixedCost;
  const marketingCost = rec.decision.marketingBudget;
  const grossProfit = roundMoney(rec.revenue - rec.cogs);
  const grossMarginPct = rec.revenue > 0 ? (grossProfit / rec.revenue) * 100 : 0;
  const netMarginPct = rec.revenue > 0 ? (rec.netProfit / rec.revenue) * 100 : 0;

  console.log('\n================================================================================');
  console.log(`MONTH-1 AUDIT DUMP (${rec.label} | ${rec.date}) — MANUAL CALCULATOR CHECK`);
  console.log('================================================================================');
  console.log(`Decision          : Price=$${rec.decision.price.toFixed(2)} | OrderQty=${rec.decision.orderQty} | Marketing=$${marketingCost.toFixed(2)} | LoanDelta=$${rec.decision.loanDelta.toFixed(2)}`);
  console.log(`FRED Inputs M1    : CPI MoM=${m1.inflationMoM}% | Arabica MoM=${m1.arabicaChangeMoM}% | Dairy MoM=${m1.dairyCpiMoM}% | Unemp=${m1.unemploymentRate}% | Prime=${m1.primeRate}% | Sent=${m1.consumerSentiment} | GDP=${m1.realGdpGrowthQoQAnnualized}% | FAFH=${m1.foodAwayFromHomeCpiMoM}%`);
  console.log(`Unit Cost M1      : $${initial.unitCost.toFixed(2)} -> $${rec.unitCost.toFixed(2)}/cup`);
  console.log(`Fixed Cost M1     : $${initial.fixedCost.toFixed(2)} -> $${fixedCostOnly.toFixed(2)}/mo`);
  console.log(`Inventory Flow    : Start ${initial.inventory} + In-Transit ${initial.inTransitInventory} = ${initial.inventory + initial.inTransitInventory} avail | Demand ${rec.demand} | Sold ${rec.unitsSold} | End Inv ${rec.endingInventory} | Next In-Transit ${rec.inTransitInventory}`);
  console.log('--------------------------------------------------------------------------------');
  console.log(`Cash Awal         : $${initial.cash.toFixed(2)}`);
  console.log(`(+) Revenue       : $${rec.revenue.toFixed(2)}   (${rec.unitsSold} cups x $${rec.decision.price.toFixed(2)})`);
  console.log(`(-) Order Cost    : $${orderCost.toFixed(2)}   (${rec.decision.orderQty} cups x $${rec.unitCost.toFixed(2)})`);
  console.log(`(-) Fixed Cost    : $${fixedCostOnly.toFixed(2)}`);
  console.log(`(-) Marketing     : $${marketingCost.toFixed(2)}`);
  console.log(`(-) Bunga Utang   : $${rec.interestExpense.toFixed(2)}`);
  console.log(`(=) Cash Akhir    : $${rec.endingCash.toFixed(2)}`);
  console.log('--------------------------------------------------------------------------------');
  console.log(`Accrual COGS      : $${rec.cogs.toFixed(2)}   (${rec.unitsSold} cups x $${rec.unitCost.toFixed(2)})`);
  console.log(`Gross Profit      : $${grossProfit.toFixed(2)}   (Gross Margin = ${grossMarginPct.toFixed(2)}%)`);
  console.log(`Net Profit (P&L)  : $${rec.netProfit.toFixed(2)}   (Net Margin   = ${netMarginPct.toFixed(2)}%)`);
  console.log('================================================================================');
}

const failedTests = results.filter((r) => !r.passed);
console.log(
  `\nSUMMARY: ${results.length - failedTests.length}/${results.length} tests PASSED, ${failedTests.length} FAILED.`,
);

if (failedTests.length > 0) {
  process.exitCode = 1;
}
