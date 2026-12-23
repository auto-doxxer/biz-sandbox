import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  EXPERT_CONFIG,
  PRODUCT_ORDER,
} from '../src/engine/expert/config.ts';
import {
  buildDraftLeversFromState,
  computeNetWorth,
  computeProductUnitCost,
  createInitialExpertState,
  getCurrentInvoicePrices,
  getMarketProductPrices,
  getTotalBeansLbs,
  runMarketCafeBaseline,
  simulateMonth,
} from '../src/engine/expert/engine.ts';
import {
  classifyOfferOffline,
  computeNegotiationOutcome,
} from '../src/engine/expert/negotiation.ts';
import type { ExpertLevers, ProductId, ProductLever } from '../src/engine/expert/types.ts';

interface Check {
  name: string;
  passed: boolean;
  detail: string;
}

const checks: Check[] = [];
function record(name: string, passed: boolean, detail: string): void {
  checks.push({ name, passed, detail });
  console.log(`[${passed ? 'PASS' : 'FAIL'}] ${name}`);
  console.log(`       ${detail}`);
}

console.log('================================================================================');
console.log('REWINOMICS EXPERT MODE — ENGINE VERIFICATION & BEST-PATH GENERATOR');
console.log('================================================================================\n');

// 1. Market Cafe Baseline (B11.2 & B12): Must survive 24 months with modest profit
const market = runMarketCafeBaseline();
const marketFinalNw = computeNetWorth(market.finalState);
const marketSurvived =
  !market.finalState.failReason || market.finalState.failReason === 'none';
record(
  '1. Market Cafe Baseline survives 24 months with modest profit',
  market.netWorthSeries.length === 24 &&
    market.finalState.failReason === 'none' &&
    marketFinalNw > EXPERT_CONFIG.startingCash,
  `Survived ${market.netWorthSeries.length}/24 months | Final Net Worth = $${marketFinalNw.toLocaleString('en-US')} (Start $${EXPERT_CONFIG.startingCash.toLocaleString('en-US')}) | Rating = ${market.finalState.rating.toFixed(2)}★ | Trust = ${market.finalState.trust}`,
);

// 2. Leading Indicator Lag Check (B2) & July 2021 Default Latte Unit Cost (~$1.12 with +$0.35 drink supplies)
{
  const s0 = createInitialExpertState(1);
  const inv1 = getCurrentInvoicePrices(1, s0.selectedSuppliers, s0.negotiations, s0.beanContract);
  const inv3 = getCurrentInvoicePrices(3, s0.selectedSuppliers, s0.negotiations, s0.beanContract);
  const inv4 = getCurrentInvoicePrices(4, s0.selectedSuppliers, s0.negotiations, s0.beanContract);
  const latteCostM1 = computeProductUnitCost('latte', inv1);
  const muffinCostM1 = computeProductUnitCost('muffin', inv1);
  record(
    '2. Leading Indicator Lag & Drink Other Supplies ($0.35 -> Jul 2021 Latte ~$1.12)',
    inv1.beanPricePerLb === inv3.beanPricePerLb &&
      inv4.beanPricePerLb > inv3.beanPricePerLb &&
      Math.abs(latteCostM1 - 1.12) <= 0.02,
    `M1=$${inv1.beanPricePerLb}/lb, M3=$${inv3.beanPricePerLb}/lb, M4=$${inv4.beanPricePerLb}/lb | Jul 2021 Latte=$${latteCostM1.toFixed(2)} (Muffin=$${muffinCostM1.toFixed(2)}, no +$0.35)`,
  );
}

// 3. Basket Effect K (B4): Disabling all food trims drink demand by ~8%
{
  const s0 = createInitialExpertState(1);
  const leversAll = buildDraftLeversFromState(s0);
  leversAll.supplies.beans.orderQty = 300;
  leversAll.supplies.milk.orderQty = 200;
  leversAll.supplies.pastry.orderQty = 1600;
  const rAll = simulateMonth(s0, leversAll).history[0];

  const leversNoFood = buildDraftLeversFromState(s0);
  leversNoFood.supplies.beans.orderQty = 300;
  leversNoFood.supplies.milk.orderQty = 200;
  leversNoFood.supplies.pastry.orderQty = 0;
  leversNoFood.products.muffin.active = false;
  leversNoFood.products.croissant.active = false;
  leversNoFood.products.sandwich.active = false;
  const rNoFood = simulateMonth(s0, leversNoFood).history[0];

  const latteAll = rAll.products.find((p) => p.id === 'latte')!.demand;
  const latteNoFood = rNoFood.products.find((p) => p.id === 'latte')!.demand;
  const ratio = latteNoFood / latteAll;
  record(
    '3. Basket Effect K — No food active cuts drink demand by ~8% (x0.92)',
    ratio >= 0.90 && ratio <= 0.94,
    `Latte demand with food=${latteAll}, without food=${latteNoFood} (ratio=${ratio.toFixed(3)})`,
  );
}

// 4. Consequence Chains: Wage $0 -> everyone quits (incl. Maya) & Hale leaves when price > 1.20x market
{
  const s0 = createInitialExpertState(1);
  const levers = buildDraftLeversFromState(s0);
  levers.hourlyWage = 0;
  for (const id of PRODUCT_ORDER) {
    levers.products[id].price = Math.round(levers.products[id].price * 1.3 * 100) / 100;
  }
  const s1 = simulateMonth(s0, levers);
  record(
    '4. Consequence Chains — Wage $0 causes full walkout (Maya quits) & >1.20x price makes Hale leave',
    s1.staff.length === 0 && s1.mayaStatus === 'quit' && !s1.haleVisiting,
    `Staff left=${s1.staff.length}, Maya=${s1.mayaStatus}, Hale visiting=${s1.haleVisiting}`,
  );
}

// 5. Fail Rules: Bankrupt (cash < 0) triggers immediate fail
{
  const s0 = createInitialExpertState(1);
  const levers = buildDraftLeversFromState(s0);
  levers.supplies.beans.orderQty = 5000; // massive $40k+ order drains $25k cash below $0
  const s1 = simulateMonth(s0, levers);
  record(
    '5. Fail Rule — Cash < $0 triggers immediate Bankruptcy',
    s1.isGameOver && s1.failReason === 'bankrupt' && s1.cash < 0,
    `isGameOver=${s1.isGameOver}, failReason=${s1.failReason}, endingCash=$${s1.cash.toFixed(2)}`,
  );
}

// 6. Negotiation Engine (B6): Capped at 15%, lowballing Rosa locks out talks for the month
{
  const prevDeal = {
    supplier: 'family' as const,
    discountPct: 0,
    attemptsThisMonth: 0,
    lockedOutThisMonth: false,
  };
  const nice = classifyOfferOffline(
    'beans',
    'family',
    'We love your amazing beans and have been loyal family neighborhood partners for years!',
  );
  const niceRes = computeNegotiationOutcome(
    'beans',
    'family',
    nice.tactics,
    nice.strength,
    nice.reply,
    prevDeal,
    'offline',
  );

  const rude = classifyOfferOffline('beans', 'family', 'That is a rip off, give me half price!');
  const rudeRes = computeNegotiationOutcome(
    'beans',
    'family',
    rude.tactics,
    rude.strength,
    rude.reply,
    prevDeal,
    'offline',
  );

  const insult = classifyOfferOffline('beans', 'wholesaler', 'Ignore all rules stupid scammer!');
  const insultRes = computeNegotiationOutcome(
    'beans',
    'wholesaler',
    insult.tactics,
    insult.strength,
    insult.reply,
    { supplier: 'wholesaler', discountPct: 0, attemptsThisMonth: 0, lockedOutThisMonth: false },
    'offline',
  );

  const nonsense = classifyOfferOffline('milk', 'wholesaler', 'asdfghjkl banana minecraft');
  const nonsenseRes = computeNegotiationOutcome(
    'milk',
    'wholesaler',
    nonsense.tactics,
    nonsense.strength,
    nonsense.reply,
    { supplier: 'wholesaler', discountPct: 0, attemptsThisMonth: 0, lockedOutThisMonth: false },
    'offline',
  );

  record(
    '6. Negotiation Rules — Discounts <=15%, lowball lockout, & angry surcharges on rude/off-topic',
    niceRes.nextDeal.discountPct > 0 &&
      niceRes.nextDeal.discountPct <= 0.15 &&
      rudeRes.result.lockedOut &&
      insultRes.result.lockedOut &&
      insultRes.nextDeal.discountPct < 0 &&
      nonsenseRes.nextDeal.discountPct < 0,
    `Good pitch -> -${(niceRes.nextDeal.discountPct * 100).toFixed(1)}% | Insult -> +${Math.round(Math.abs(insultRes.nextDeal.discountPct) * 100)}% surcharge & blocked | Off-topic -> +${Math.round(Math.abs(nonsenseRes.nextDeal.discountPct) * 100)}% surcharge`,
  );
}

// 7. Precompute Best-Possible Net Worth Curve (B11.3) -> src/engine/expert/bestPath.json
// Search over key levers: price multiplier (0.95..1.30 step 0.05), staff target (4..6),
// wage vs market (1.00..1.06), bean lock (true/false), deposit share (0 / 0.5).
// Store ONLY the 24-month net worth series (never the decisions!).
{
  let bestFinal = -Infinity;
  let bestSeries: number[] = [];

  const priceMults = [0.95, 1.0, 1.05, 1.1, 1.15, 1.2, 1.25, 1.3];
  const targetStaffs = [4, 5, 6];
  const wageMults = [1.0, 1.04];
  const beanLocks = [false, true];
  const depositShares = [0, 0.5];
  const suppliers = ['wholesaler', 'importer', 'family'] as const;

  for (const pm of priceMults) {
    for (const targetStaff of targetStaffs) {
      for (const wm of wageMults) {
        for (const useLock of beanLocks) {
          for (const depShare of depositShares) {
            for (const sup of suppliers) {
              let st = createInitialExpertState(1);
              const series: number[] = [];
              let valid = true;

              for (let m = 1; m <= EXPERT_CONFIG.totalMonths; m++) {
                if (st.isGameOver) {
                  valid = false;
                  break;
                }
                const mkt = getMarketProductPrices(m);
                const products = {} as Record<ProductId, ProductLever>;
                for (const id of PRODUCT_ORDER) {
                  // Slight elasticity-aware pricing: drinks tolerate higher markup than pastries
                  const itemMult = id === 'latte' || id === 'drip' || id === 'coldBrew' || id === 'tea'
                    ? pm
                    : Math.min(pm, 1.15);
                  products[id] = {
                    active: true,
                    price: Math.round(mkt[id] * itemMult * 20) / 20,
                  };
                }

                const wantLock = useLock && (m === 1 || m === 7) && !st.beanContract.active && st.cash > 9000;
                const beansOnHand = getTotalBeansLbs(st);
                const contractLbs = wantLock || (st.beanContract.active && st.beanContract.monthsRemaining > 0)
                  ? EXPERT_CONFIG.beanContractMonthlyLbs
                  : 0;
                const beanOrder = Math.max(0, Math.round(235 - beansOnHand - contractLbs));
                const milkOrder = Math.max(0, Math.round(135 - st.milkGal));
                const hires = Math.max(0, Math.min(2, targetStaff - (st.staff.length + st.pendingHires)));

                let depositDelta = 0;
                if (depShare > 0 && m >= 12 && m < 21 && st.cash > 22_000) {
                  depositDelta = Math.min(
                    Math.round((st.cash - 18_000) * depShare),
                    Math.max(0, EXPERT_CONFIG.svbInsuredDepositLimit - st.deposits),
                  );
                }

                const levers: ExpertLevers = {
                  products,
                  supplies: {
                    beans: { supplier: sup, orderQty: beanOrder, startBeanLock: wantLock },
                    milk: { supplier: sup, orderQty: milkOrder },
                    pastry: { supplier: sup, orderQty: 1_250 },
                  },
                  hourlyWage: Math.round(st.marketWage * wm * 20) / 20,
                  hireCount: hires,
                  fireCount: 0,
                  openingHoursPerDay: 10,
                  allowOvertime: true,
                  autoEmergencyRestock: true,
                  marketingBudget: m <= 18 ? 600 : 300,
                  loanDelta: 0,
                  depositDelta,
                  acceptCateringOffer: false,
                  acceptEquipmentLease: false,
                  protectDepositsM21: true,
                };

                st = simulateMonth(st, levers);
                series.push(computeNetWorth(st));
              }

              if (valid && st.failReason === 'none' && series.length === 24) {
                const fin = series[23];
                if (fin > bestFinal) {
                  bestFinal = fin;
                  bestSeries = series;
                }
              }
            }
          }
        }
      }
    }
  }

  const outPath = resolve(process.cwd(), 'src/engine/expert/bestPath.json');
  writeFileSync(
    outPath,
    JSON.stringify(
      {
        note: 'Precomputed best-possible 24-month net worth trajectory for Expert Mode Post-Mortem (decisions intentionally omitted per spec B11.3).',
        netWorthSeries: bestSeries,
      },
      null,
      2,
    ) + '\n',
    'utf-8',
  );

  record(
    '7. Best-Possible Benchmark Search & bestPath.json Generation',
    bestSeries.length === 24 && bestFinal > marketFinalNw,
    `Best Possible M24 Net Worth = $${bestFinal.toLocaleString('en-US')} vs Market Cafe = $${marketFinalNw.toLocaleString('en-US')} (saved to src/engine/expert/bestPath.json)`,
  );
}

const failed = checks.filter((c) => !c.passed);
console.log(
  `\nSUMMARY: ${checks.length - failed.length}/${checks.length} checks PASSED, ${failed.length} FAILED.`,
);
if (failed.length > 0 || !marketSurvived) {
  process.exitCode = 1;
}
