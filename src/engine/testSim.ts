import type { GameState, MacroMonth, MonthlyRecord, PlayerDecision } from '../types/game.ts';
import { computeEndingMetrics, evaluateEnding } from './endings.ts';
import { loadDefaultScenario } from './scenarioLoader.ts';
import { createInitialState, stepMonth } from './simulation.ts';

const SCENARIO = loadDefaultScenario();
const SCENARIOS = SCENARIO.months;
const CHECKPOINT_MONTHS = new Set([1, 6, 12, 18, 24]);

interface StrategyDefinition {
  code: string;
  name: string;
  description: string;
  decide: (state: GameState, macro: MacroMonth) => PlayerDecision;
}

/**
 * (A) Balanced Strategy:
 * Tracks inflation with disciplined pricing, maintains moderate marketing,
 * plans inventory 1 month ahead for the in-transit lead time, and pays down debt when cash allows.
 */
function balancedStrategy(state: GameState, macro: MacroMonth): PlayerDecision {
  const projectedUnitCost = state.unitCost * (1 + macro.inflationRate / 100);
  const price = Math.round(projectedUnitCost * 2.02 * 100) / 100;
  const marketingBudget = macro.demandIndex < 0.92 ? 1_500 : 2_000;

  // Forecast current & next-month demand to account for the 1-month order lead time.
  const repFactor = 0.15 + 0.85 * Math.pow(state.reputation / 75, 1.15);
  const mktFactor = 1 + 0.45 * (marketingBudget / (marketingBudget + 4_000));
  const estMonthlyDemand = Math.round(
    state.baseDemand * macro.demandIndex * mktFactor * repFactor,
  );

  const availableThisMonth = state.inventory + state.inTransitInventory;
  const projectedEndInv = Math.max(0, availableThisMonth - estMonthlyDemand);
  const safetyBuffer = 180;
  const orderQty = Math.max(0, estMonthlyDemand + safetyBuffer - projectedEndInv);

  // Pay down debt steadily when cash buffer is comfortable, especially under high interest rates.
  const estimatedOrderCost = orderQty * projectedUnitCost;
  const cashBufferThreshold = macro.interestRate >= 6 ? 48_000 : 55_000;
  let loanDelta = 0;

  if (state.debt > 0 && state.cash - estimatedOrderCost > cashBufferThreshold) {
    loanDelta = -Math.min(state.debt, 5_000);
  }

  return {
    price,
    orderQty,
    marketingBudget,
    loanDelta,
  };
}

/**
 * (B) Panic / Reckless Stock-Cutting Strategy:
 * Reacts to inflation and rate hikes by slashing orders drastically, zeroing marketing,
 * and hiking prices excessively—triggering recurring stockouts and reputation collapse.
 */
function panicStockCutStrategy(state: GameState, macro: MacroMonth): PlayerDecision {
  const projectedUnitCost = state.unitCost * (1 + macro.inflationRate / 100);
  const price = Math.round(projectedUnitCost * 2.48 * 100) / 100;
  const marketingBudget = 0;

  // Panics and slashes replenishment whenever inflation or interest rises.
  let orderQty = 320;
  if (macro.inflationRate >= 0.6 || macro.interestRate >= 5) {
    orderQty = 120;
  }
  if (state.month >= 6 && state.cash < 55_000) {
    orderQty = 0;
  }

  return {
    price,
    orderQty,
    marketingBudget,
    loanDelta: 0,
  };
}

/**
 * (C) Over-Leveraged Debt Strategy:
 * Relies heavily on borrowing despite rising interest rates, overspends on diminishing-return
 * marketing, prices too thin to cover overhead + interest, and never repays principal.
 */
function heavyDebtStrategy(state: GameState, macro: MacroMonth): PlayerDecision {
  const projectedUnitCost = state.unitCost * (1 + macro.inflationRate / 100);
  // Thin margin pricing leaves operating profit unable to keep up with overhead & debt service.
  const price = Math.round(projectedUnitCost * 1.78 * 100) / 100;
  const marketingBudget = 6_000;

  // Orders generously to avoid stockouts while funding cash shortfalls through continuous borrowing.
  const estDemand = Math.round(state.baseDemand * macro.demandIndex * 1.25);
  const availableThisMonth = state.inventory + state.inTransitInventory;
  const projectedEndInv = Math.max(0, availableThisMonth - estDemand);
  const orderQty = Math.max(200, estDemand + 120 - projectedEndInv);

  // Borrows aggressively whenever cash drops below a thin $35k runway buffer.
  const loanDelta = state.cash < 35_000 ? 18_000 : 0;

  return {
    price,
    orderQty,
    marketingBudget,
    loanDelta,
  };
}

const STRATEGIES: StrategyDefinition[] = [
  {
    code: 'A',
    name: 'Strategi Seimbang (Balanced Operator)',
    description: 'Inflation-indexed pricing, steady marketing, lead-time inventory planning, disciplined deleveraging.',
    decide: balancedStrategy,
  },
  {
    code: 'B',
    name: 'Strategi Panik / Asal Potong Stok (Panic Stock-Cutter)',
    description: 'Drastic inventory cuts, zero marketing, and aggressive price hikes under macro pressure.',
    decide: panicStockCutStrategy,
  },
  {
    code: 'C',
    name: 'Strategi Terlalu Banyak Utang (Over-Leveraged Borrower)',
    description: 'Heavy continuous borrowing into an 8.5% rate cycle with thin margins and bloated marketing spend.',
    decide: heavyDebtStrategy,
  },
];

function fmtUsd(value: number): string {
  const sign = value < 0 ? '-' : '';
  return `${sign}$${Math.abs(Math.round(value)).toLocaleString('en-US')}`;
}

function pad(text: string, width: number, align: 'left' | 'right' = 'right'): string {
  if (text.length >= width) return text;
  const spaces = ' '.repeat(width - text.length);
  return align === 'right' ? spaces + text : text + spaces;
}

function printCheckpointRow(rec: MonthlyRecord, note = ''): void {
  const row = [
    pad(`M${rec.month} (${rec.label})`, 14, 'left'),
    pad(fmtUsd(rec.endingCash), 11),
    pad(`${rec.endingInventory}/${rec.inTransitInventory}`, 11),
    pad(fmtUsd(rec.endingDebt), 11),
    pad(`${rec.endingReputation.toFixed(1)}`, 6),
    pad(`${rec.unitsSold}/${rec.demand}`, 11),
    pad(fmtUsd(rec.netProfit), 10),
    pad(fmtUsd(rec.interestExpense), 9),
  ].join(' | ');

  console.log(note ? `${row}  <-- ${note}` : row);
}

function runStrategySimulation(strategy: StrategyDefinition): void {
  let state = createInitialState();

  for (const macro of SCENARIOS) {
    if (state.isGameOver) {
      break;
    }
    const decision = strategy.decide(state, macro);
    state = stepMonth(state, decision, macro);
  }

  const ending = evaluateEnding(state);
  const metrics = computeEndingMetrics(state);
  const lastRecord = state.history[state.history.length - 1];

  console.log('='.repeat(104));
  console.log(`[Strategy ${strategy.code}] ${strategy.name}`);
  console.log(`Profile : ${strategy.description}`);
  console.log('-'.repeat(104));
  console.log(
    [
      pad('Month', 14, 'left'),
      pad('Cash', 11),
      pad('Inv/Trns', 11),
      pad('Debt', 11),
      pad('Rep', 6),
      pad('Sold/Dem', 11),
      pad('Profit', 10),
      pad('Interest', 9),
    ].join(' | '),
  );
  console.log('-'.repeat(104));

  for (const rec of state.history) {
    const isCheckpoint = CHECKPOINT_MONTHS.has(rec.month);
    const isEarlyGameOver = rec === lastRecord && rec.month < 24;

    if (isCheckpoint || isEarlyGameOver) {
      const note = isEarlyGameOver ? 'GAME OVER EARLY' : '';
      printCheckpointRow(rec, note);
    }
  }

  console.log('-'.repeat(104));
  console.log(
    `Months Survived : ${state.history.length}/24 | Total Profit: ${fmtUsd(metrics.totalProfit)} | ` +
      `Total Stockouts: ${metrics.totalStockouts} mo (${metrics.totalUnmetUnits} units) | ` +
      `Interest Paid: ${fmtUsd(metrics.totalInterestPaid)}`,
  );
  console.log(
    `ENDING          : ${ending.title} [Rank ${ending.rank}] (${ending.archetype})`,
  );
  console.log(`Key Lesson      : ${ending.keyLesson}`);
  console.log('');
}

console.log('\n=== BUSINESS SURVIVAL SANDBOX: 24-MONTH ENGINE VERIFICATION ===');
console.log(`Scenario : ${SCENARIO.label} [${SCENARIO.scenarioId}]`);
console.log(`Months   : ${SCENARIOS[0]?.label} -> ${SCENARIOS[SCENARIOS.length - 1]?.label} (${SCENARIOS.length} months)\n`);

for (const strategy of STRATEGIES) {
  runStrategySimulation(strategy);
}
