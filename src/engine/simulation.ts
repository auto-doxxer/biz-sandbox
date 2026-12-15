import type {
  DelayedEffect,
  EventEffect,
  GameMode,
  GameState,
  MacroMonth,
  MonthlyRecord,
  PlayerDecision,
} from '../types/game.ts';

/**
 * Baseline unit economics and control-loop constants for a small US independent coffee shop
 * (24-month simulation driven by 9 FRED macroeconomic series, Jul 2021 - Jun 2023).
 */
export const SIMULATION_CONFIG = {
  totalMonths: 24,
  initialCash: 25_000,
  initialDebt: 0,
  initialStaffCount: 4,
  /** Starting sellable stock (cup-equivalents of beans, milk, cups/lids). */
  initialInventory: 2_600,
  /** Stock ordered prior to Month 1 that arrives at the start of Month 1. */
  initialInTransitInventory: 2_600,
  initialReputation: 75,
  /** Monthly fixed overhead: ~$4,600 rent/utilities + 4 staff @ ~$2,600/mo payroll. */
  initialFixedCost: 15_000,
  /** Baseline monthly payroll share per staff member used when hiring/laying off. */
  initialPayrollPerStaff: 2_600,
  /** Variable COGS per cup (Arabica beans, dairy, cup/lid/syrup). */
  initialUnitCost: 1.55,
  /** Local market fair coffee price benchmark per cup (USD). */
  initialReferencePrice: 5.25,
  /** Baseline monthly demand in cups (~160 cups/day). */
  initialBaseDemand: 4_800,
  /** Max cups a single staff member can reliably serve per month without equipment upgrade. */
  baseCupsPerStaff: 1_650,
  /** Base credit line at low-rate regime (3.25% Prime) before rate & reputation adjustments. */
  baseCreditLine: 42_000,
  /** Base price elasticity before Consumer Sentiment & Food Away from Home adjustments. */
  basePriceElasticity: 1.65,
  maxPriceMultiplier: 2.1,
  /** Maximum demand lift from local marketing at saturation (+35%). */
  maxMarketingLift: 0.35,
  /** Half-saturation monthly marketing spend (USD). */
  marketingHalfSaturation: 1_200,
  /** Price ratio above market reference price before price-gouging penalty applies. */
  gougingThresholdRatio: 1.3,
  /** Reputation threshold at or below which customer trust collapses. */
  minSurvivalReputation: 5,
  /** Natural unemployment rate benchmark below which tight labor adds wage pressure (%). */
  naturalUnemploymentRate: 4.5,
  /** UMCSENT neutral baseline for demand index calculation. */
  sentimentBaseline: 80,
  /** Annualized Real GDP neutral growth benchmark (%). */
  gdpNeutralGrowth: 2.0,
} as const;

/**
 * Strategic CapEx upgrade: commercial multi-group Hale Espresso machine.
 */
export const HALE_ESPRESSO_CONFIG = {
  cost: 8_500,
  /** 10% permanent COGS efficiency from precision extraction and lower bean/milk waste. */
  unitCostMultiplier: 0.9,
  /** Immediate quality & speed boost to customer reputation. */
  reputationBonus: 6,
  /** Extra monthly cup throughput per staff member. */
  capacityPerStaffBonus: 300,
  /** Scheduled preventative maintenance tune-up 6 months after purchase. */
  tuneUpDelayMonths: 6,
  tuneUpCost: 450,
  tuneUpReputationBonus: 2,
} as const;

export interface StepMetadata {
  triggeredEventId?: string;
  selectedChoiceId?: string;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

function roundOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

function roundThreeDecimals(value: number): number {
  return Math.round(value * 1000) / 1000;
}

/**
 * Computes the active bank credit limit using FRED Bank Prime Loan Rate (MPRIME),
 * shop reputation, and simulation difficulty mode.
 */
export function computeCreditLimit(
  primeRate: number,
  reputation: number,
  mode: GameMode,
): number {
  // Credit crunch mechanism: rising Prime Rate sharply shrinks available SMB credit lines.
  const rateTightening = clamp(1 - (primeRate - 3.25) * 0.085, 0.45, 1.05);
  const reputationFactor = clamp(0.5 + (clamp(reputation, 0, 100) / 100) * 0.6, 0.5, 1.1);
  const modeFactor = mode === 'expert' ? 0.9 : 1.0;

  const rawLimit =
    SIMULATION_CONFIG.baseCreditLine * rateTightening * reputationFactor * modeFactor;
  return Math.max(5_000, Math.round(rawLimit / 500) * 500);
}

/**
 * Computes macroeconomic demand index from FRED Consumer Sentiment (UMCSENT)
 * and annualized Real GDP growth (A191RL1Q225SBEA).
 */
export function computeMacroDemandIndex(macro: MacroMonth): number {
  const sentimentFactor =
    1 +
    ((macro.consumerSentiment - SIMULATION_CONFIG.sentimentBaseline) /
      SIMULATION_CONFIG.sentimentBaseline) *
      0.4;

  const gdpShift = clamp(
    (macro.realGdpGrowthQoQAnnualized - SIMULATION_CONFIG.gdpNeutralGrowth) * 0.012,
    -0.08,
    0.08,
  );
  const gdpFactor = 1 + gdpShift;

  return roundThreeDecimals(clamp(sentimentFactor * gdpFactor, 0.65, 1.25));
}

/**
 * Creates a fresh starting state for a small US coffee shop at Month 1.
 */
export function createInitialState(
  mode: GameMode = 'learner',
  runNumber = 1,
): GameState {
  const startingCreditLimit = computeCreditLimit(
    3.25,
    SIMULATION_CONFIG.initialReputation,
    mode,
  );

  return {
    month: 1,
    cash: SIMULATION_CONFIG.initialCash,
    inventory: SIMULATION_CONFIG.initialInventory,
    inTransitInventory: SIMULATION_CONFIG.initialInTransitInventory,
    debt: SIMULATION_CONFIG.initialDebt,
    creditLimit: startingCreditLimit,
    reputation: SIMULATION_CONFIG.initialReputation,
    staffCount: SIMULATION_CONFIG.initialStaffCount,
    fixedCost: SIMULATION_CONFIG.initialFixedCost,
    unitCost: SIMULATION_CONFIG.initialUnitCost,
    marketReferencePrice: SIMULATION_CONFIG.initialReferencePrice,
    baseDemand: SIMULATION_CONFIG.initialBaseDemand,
    mode,
    runNumber: Math.max(1, Math.round(runNumber)),
    cdBenchmarkValue: SIMULATION_CONFIG.initialCash,
    hasHaleEspresso: false,
    delayedEffects: [],
    isGameOver: false,
    history: [],
  };
}

/**
 * Strategic upgrade helper: buys the commercial Hale Espresso machine.
 * Reduces unit cost by 10%, boosts reputation & per-staff throughput,
 * and schedules a 6-month preventative tune-up in the delayedEffects queue.
 */
export function buyHaleEspresso(state: GameState): GameState {
  if (
    state.isGameOver ||
    state.hasHaleEspresso ||
    state.cash < HALE_ESPRESSO_CONFIG.cost
  ) {
    return state;
  }

  const tuneUpMonth = state.month + HALE_ESPRESSO_CONFIG.tuneUpDelayMonths;
  const scheduledTuneUp: DelayedEffect = {
    id: `hale-espresso-tuneup-r${state.runNumber}-m${tuneUpMonth}`,
    triggerMonth: tuneUpMonth,
    label: 'Hale Espresso 6-Month Gasket & Boiler Tune-Up',
    effects: {
      cashDelta: -HALE_ESPRESSO_CONFIG.tuneUpCost,
      reputationDelta: HALE_ESPRESSO_CONFIG.tuneUpReputationBonus,
    },
  };

  return {
    ...state,
    cash: roundMoney(state.cash - HALE_ESPRESSO_CONFIG.cost),
    unitCost: Math.max(
      0.5,
      roundMoney(state.unitCost * HALE_ESPRESSO_CONFIG.unitCostMultiplier),
    ),
    reputation: clamp(
      roundOneDecimal(state.reputation + HALE_ESPRESSO_CONFIG.reputationBonus),
      0,
      100,
    ),
    hasHaleEspresso: true,
    delayedEffects:
      tuneUpMonth <= SIMULATION_CONFIG.totalMonths
        ? [...state.delayedEffects, scheduledTuneUp]
        : state.delayedEffects,
  };
}

/**
 * Time Loop helper: starts a new 24-month run preserving the current mode
 * and incrementing runNumber.
 */
export function startNextLoop(state: GameState): GameState {
  return createInitialState(state.mode, state.runNumber + 1);
}

interface EffectAccumulator {
  cashDelta: number;
  inventoryDelta: number;
  inTransitInventoryDelta: number;
  debtDelta: number;
  reputationDelta: number;
  staffDelta: number;
  fixedCostDelta: number;
  fixedCostMultiplier: number;
  unitCostMultiplier: number;
  demandMultiplier: number;
  creditLimitDelta: number;
  newlyScheduled: DelayedEffect[];
}

function accumulateEffects(
  effectsList: EventEffect[],
  currentMonth: number,
  runNumber: number,
): EffectAccumulator {
  const acc: EffectAccumulator = {
    cashDelta: 0,
    inventoryDelta: 0,
    inTransitInventoryDelta: 0,
    debtDelta: 0,
    reputationDelta: 0,
    staffDelta: 0,
    fixedCostDelta: 0,
    fixedCostMultiplier: 1,
    unitCostMultiplier: 1,
    demandMultiplier: 1,
    creditLimitDelta: 0,
    newlyScheduled: [],
  };

  for (const eff of effectsList) {
    acc.cashDelta += eff.cashDelta ?? 0;
    acc.inventoryDelta += eff.inventoryDelta ?? 0;
    acc.inTransitInventoryDelta += eff.inTransitInventoryDelta ?? 0;
    acc.debtDelta += eff.debtDelta ?? 0;
    acc.reputationDelta += eff.reputationDelta ?? 0;
    acc.staffDelta += eff.staffDelta ?? 0;
    acc.fixedCostDelta += eff.fixedCostDelta ?? 0;
    acc.fixedCostMultiplier *= eff.fixedCostMultiplier ?? 1;
    acc.unitCostMultiplier *= eff.unitCostMultiplier ?? 1;
    acc.demandMultiplier *= eff.demandMultiplier ?? 1;
    acc.creditLimitDelta += eff.creditLimitDelta ?? 0;

    if (eff.scheduledDelayedEffects && eff.scheduledDelayedEffects.length > 0) {
      for (const template of eff.scheduledDelayedEffects) {
        const triggerMonth = currentMonth + Math.max(1, Math.round(template.delayMonths));
        if (triggerMonth <= SIMULATION_CONFIG.totalMonths) {
          acc.newlyScheduled.push({
            id: `${template.id}-r${runNumber}-m${triggerMonth}`,
            triggerMonth,
            label: template.label,
            effects: template.effects,
          });
        }
      }
    }
  }

  return acc;
}

/**
 * Computes effective monthly coffee cup demand using:
 * - FRED Consumer Sentiment (UMCSENT) + Real GDP (A191RL1Q225SBEA) via demandIndex
 * - Price elasticity relative to Food Away from Home CPI-adjusted marketReferencePrice
 * - Diminishing-return local marketing (Michaelis-Menten saturation)
 * - Reputation feedback loop
 */
function calculateEffectiveDemand(
  baseDemand: number,
  price: number,
  marketReferencePrice: number,
  marketingBudget: number,
  reputation: number,
  macro: MacroMonth,
  demandIndex: number,
  eventDemandMultiplier: number,
): { demand: number; priceRatio: number } {
  const safePrice = Math.max(0.5, price);
  const priceRatio = safePrice / Math.max(1, marketReferencePrice);

  // Lower consumer sentiment makes shoppers more price-sensitive;
  // higher Food Away from Home inflation means competitors are raising prices too.
  const sentimentElasticityShift =
    Math.max(0, (70 - macro.consumerSentiment) / 40) * 0.45;
  const fafhToleranceRelief =
    Math.max(0, macro.foodAwayFromHomeCpiMoM - 0.3) * 0.12;
  const effectiveElasticity = clamp(
    SIMULATION_CONFIG.basePriceElasticity +
      sentimentElasticityShift -
      fafhToleranceRelief,
    1.2,
    2.35,
  );

  const priceMultiplier = Math.min(
    SIMULATION_CONFIG.maxPriceMultiplier,
    Math.pow(priceRatio, -effectiveElasticity),
  );

  const safeMarketing = Math.max(0, marketingBudget);
  const marketingMultiplier =
    1 +
    SIMULATION_CONFIG.maxMarketingLift *
      (safeMarketing / (safeMarketing + SIMULATION_CONFIG.marketingHalfSaturation));

  const normalizedRep = clamp(reputation, 0, 100) / SIMULATION_CONFIG.initialReputation;
  const reputationMultiplier = 0.15 + 0.85 * Math.pow(normalizedRep, 1.15);

  const rawDemand =
    baseDemand *
    demandIndex *
    priceMultiplier *
    marketingMultiplier *
    reputationMultiplier *
    Math.max(0, eventDemandMultiplier);

  return {
    demand: Math.max(0, Math.round(rawDemand)),
    priceRatio,
  };
}

/**
 * Pure state transition advancing the coffee-shop simulation by one month.
 * Connects all 9 real FRED indicators without mutating input state.
 */
export function stepMonth(
  state: GameState,
  decision: PlayerDecision,
  macro: MacroMonth,
  choiceEffect?: EventEffect,
  metadata?: StepMetadata,
): GameState {
  if (state.isGameOver) {
    return state;
  }

  const currentMonth = macro.month || state.month;

  const sanitizedDecision: PlayerDecision = {
    price: Math.max(0.5, roundMoney(decision.price)),
    orderQty: Math.max(0, Math.round(decision.orderQty)),
    marketingBudget: Math.max(0, roundMoney(decision.marketingBudget)),
    loanDelta: roundMoney(decision.loanDelta),
    staffDelta: Math.round(decision.staffDelta ?? 0),
  };

  // 1. Process delayedEffects queue due this month + optional current dilemma choiceEffect.
  const dueDelayedEffects: DelayedEffect[] = [];
  const remainingDelayedEffects: DelayedEffect[] = [];

  for (const delayed of state.delayedEffects) {
    if (delayed.triggerMonth <= currentMonth) {
      dueDelayedEffects.push(delayed);
    } else {
      remainingDelayedEffects.push(delayed);
    }
  }

  const activeEffectsList: EventEffect[] = dueDelayedEffects.map((d) => d.effects);
  if (choiceEffect) {
    activeEffectsList.push(choiceEffect);
  }

  const combinedEffects = accumulateEffects(
    activeEffectsList,
    currentMonth,
    state.runNumber,
  );
  const nextDelayedEffects = [
    ...remainingDelayedEffects,
    ...combinedEffects.newlyScheduled,
  ];
  const appliedDelayedEffectIds = dueDelayedEffects.map((d) => d.id);

  // 2. FRED Cost Channels:
  // (a) Unit Cost driven by Arabica Coffee (35%) + Dairy CPI (30%) + General CPI (35%).
  const unitCostPctChange =
    0.35 * macro.arabicaChangeMoM +
    0.3 * macro.dairyCpiMoM +
    0.35 * macro.inflationMoM;
  let currentUnitCost =
    state.unitCost *
    (1 + unitCostPctChange / 100) *
    combinedEffects.unitCostMultiplier;
  currentUnitCost = Math.max(0.5, roundMoney(currentUnitCost));

  // (b) Fixed Cost driven by Headline CPI (rent/utilities) + Unemployment tightness (wage pressure).
  const laborTightnessGap = Math.max(
    0,
    SIMULATION_CONFIG.naturalUnemploymentRate - macro.unemploymentRate,
  );
  const monthlyWagePressurePct = laborTightnessGap * 0.25;
  const fixedCostPctChange = macro.inflationMoM + 0.7 * monthlyWagePressurePct;

  const nextStaffCount = Math.max(
    1,
    state.staffCount + (sanitizedDecision.staffDelta ?? 0) + combinedEffects.staffDelta,
  );
  const netStaffChange = nextStaffCount - state.staffCount;
  const inflationScale =
    state.fixedCost / Math.max(1, SIMULATION_CONFIG.initialFixedCost);
  const currentPayrollPerStaff =
    SIMULATION_CONFIG.initialPayrollPerStaff * inflationScale;

  let currentFixedCost =
    (state.fixedCost + netStaffChange * currentPayrollPerStaff) *
      (1 + fixedCostPctChange / 100) *
      combinedEffects.fixedCostMultiplier +
    combinedEffects.fixedCostDelta;
  currentFixedCost = Math.max(1_000, roundMoney(currentFixedCost));

  // (c) Market reference price tracks Food Away from Home CPI (CUSR0000SEFV).
  const nextMarketReferencePrice = Math.max(
    1,
    roundMoney(
      state.marketReferencePrice * (1 + macro.foodAwayFromHomeCpiMoM / 100),
    ),
  );

  // 3. Apply immediate balance-sheet shocks & update dynamic FRED Prime Rate creditLimit.
  const preSaleReputation = clamp(
    state.reputation + combinedEffects.reputationDelta,
    0,
    100,
  );
  const activeCreditLimit = Math.max(
    0,
    computeCreditLimit(macro.primeRate, preSaleReputation, state.mode) +
      combinedEffects.creditLimitDelta,
  );

  let workingDebt = Math.max(0, roundMoney(state.debt + combinedEffects.debtDelta));
  let netLoanCashFlow = 0;

  if (sanitizedDecision.loanDelta > 0) {
    const availableCreditHeadroom = Math.max(0, activeCreditLimit - workingDebt);
    const actualBorrow = Math.min(sanitizedDecision.loanDelta, availableCreditHeadroom);
    workingDebt = roundMoney(workingDebt + actualBorrow);
    netLoanCashFlow = actualBorrow;
  } else if (sanitizedDecision.loanDelta < 0) {
    const actualRepayment = Math.min(workingDebt, Math.abs(sanitizedDecision.loanDelta));
    workingDebt = roundMoney(workingDebt - actualRepayment);
    netLoanCashFlow = -actualRepayment;
  }

  // Monthly interest expense driven by FRED Bank Prime Loan Rate (MPRIME).
  const annualBorrowRate =
    Math.max(0, macro.primeRate) + (state.mode === 'expert' ? 1.5 : 0);
  const interestExpense = roundMoney(workingDebt * (annualBorrowRate / 100 / 12));

  // 4. Time Delay (1-month lead time) for coffee shop inventory:
  // Last month's inTransitInventory arrives now; this month's orderQty deducts cash immediately
  // and becomes next month's inTransitInventory.
  const arrivingInventory = Math.max(
    0,
    Math.round(state.inTransitInventory + combinedEffects.inTransitInventoryDelta),
  );
  const availableInventory = Math.max(
    0,
    Math.round(
      state.inventory + arrivingInventory + combinedEffects.inventoryDelta,
    ),
  );
  const nextInTransitInventory = sanitizedDecision.orderQty;
  const orderCashOutflow = roundMoney(sanitizedDecision.orderQty * currentUnitCost);

  // 5. Demand model driven by Consumer Sentiment, Real GDP, Food Away from Home, Price, Marketing & Reputation.
  const demandIndex = computeMacroDemandIndex(macro);
  const { demand, priceRatio } = calculateEffectiveDemand(
    state.baseDemand,
    sanitizedDecision.price,
    nextMarketReferencePrice,
    sanitizedDecision.marketingBudget,
    preSaleReputation,
    macro,
    demandIndex,
    combinedEffects.demandMultiplier,
  );

  // Service capacity scales with staffCount and commercial Hale Espresso upgrade.
  const cupsPerStaff =
    SIMULATION_CONFIG.baseCupsPerStaff +
    (state.hasHaleEspresso ? HALE_ESPRESSO_CONFIG.capacityPerStaffBonus : 0);
  const serviceCapacity = nextStaffCount * cupsPerStaff;

  const unitsSold = Math.min(demand, availableInventory, serviceCapacity);
  const unmetDemand = Math.max(0, demand - unitsSold);
  const endingInventory = availableInventory - unitsSold;

  // 6. Income statement, cash flow settlement, & FRED 12-Month CD Benchmark compounding.
  const revenue = roundMoney(unitsSold * sanitizedDecision.price);
  const cogs = roundMoney(unitsSold * currentUnitCost);
  const operatingExpenses = roundMoney(
    currentFixedCost + sanitizedDecision.marketingBudget,
  );
  const netProfit = roundMoney(revenue - cogs - operatingExpenses - interestExpense);

  const endingCash = roundMoney(
    state.cash +
      combinedEffects.cashDelta +
      netLoanCashFlow +
      revenue -
      orderCashOutflow -
      operatingExpenses -
      interestExpense,
  );

  const nextCdBenchmarkValue = roundMoney(
    state.cdBenchmarkValue * (1 + Math.max(0, macro.cdRate12mNational) / 100 / 12),
  );

  // 7. Feedback loop: Stockout / understaffing penalty & reputation recovery.
  let reputationChange = 0;
  const penaltyScale = state.mode === 'expert' ? 1.2 : 1.0;

  if (demand > 0 && unmetDemand > 0) {
    const unmetRatio = unmetDemand / demand;
    reputationChange -= (3 + 22 * unmetRatio) * penaltyScale;
  } else if (unitsSold > 0) {
    const marketingTrustBonus =
      sanitizedDecision.marketingBudget > 0
        ? 0.8 *
          (sanitizedDecision.marketingBudget /
            (sanitizedDecision.marketingBudget +
              SIMULATION_CONFIG.marketingHalfSaturation))
        : 0;
    reputationChange += 1.2 + marketingTrustBonus;
  }

  if (priceRatio > SIMULATION_CONFIG.gougingThresholdRatio) {
    const gougingPenalty = Math.min(
      6,
      (priceRatio - SIMULATION_CONFIG.gougingThresholdRatio) * 10 * penaltyScale,
    );
    reputationChange -= gougingPenalty;
  }

  const endingReputation = clamp(
    roundOneDecimal(preSaleReputation + reputationChange),
    0,
    100,
  );

  // 8. Game Over Check.
  const isGameOver =
    endingCash <= 0 ||
    endingReputation <= SIMULATION_CONFIG.minSurvivalReputation ||
    currentMonth >= SIMULATION_CONFIG.totalMonths;

  const record: MonthlyRecord = {
    month: currentMonth,
    label: macro.dateLabel,
    date: macro.date,
    decision: sanitizedDecision,
    macro,
    demandIndex,
    demand,
    serviceCapacity,
    unitsSold,
    unmetDemand,
    revenue,
    cogs,
    interestExpense,
    operatingExpenses,
    netProfit,
    unitCost: currentUnitCost,
    fixedCost: currentFixedCost,
    endingCash,
    endingInventory,
    inTransitInventory: nextInTransitInventory,
    endingDebt: workingDebt,
    creditLimit: activeCreditLimit,
    staffCount: nextStaffCount,
    endingReputation,
    cdBenchmarkValue: nextCdBenchmarkValue,
    appliedDelayedEffectIds,
    ...(metadata?.triggeredEventId
      ? { triggeredEventId: metadata.triggeredEventId }
      : {}),
    ...(metadata?.selectedChoiceId
      ? { selectedChoiceId: metadata.selectedChoiceId }
      : {}),
  };

  return {
    month: isGameOver ? currentMonth : currentMonth + 1,
    cash: endingCash,
    inventory: endingInventory,
    inTransitInventory: nextInTransitInventory,
    debt: workingDebt,
    creditLimit: activeCreditLimit,
    reputation: endingReputation,
    staffCount: nextStaffCount,
    fixedCost: currentFixedCost,
    unitCost: currentUnitCost,
    marketReferencePrice: nextMarketReferencePrice,
    baseDemand: state.baseDemand,
    mode: state.mode,
    runNumber: state.runNumber,
    cdBenchmarkValue: nextCdBenchmarkValue,
    hasHaleEspresso: state.hasHaleEspresso,
    delayedEffects: nextDelayedEffects,
    isGameOver,
    history: [...state.history, record],
  };
}
