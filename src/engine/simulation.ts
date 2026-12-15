import type {
  EventEffect,
  GameState,
  MacroMonth,
  MonthlyRecord,
  PlayerDecision,
} from '../types/game.ts';

/**
 * Baseline unit economics and control-loop constants for the 24-month simulation.
 */
export const SIMULATION_CONFIG = {
  totalMonths: 24,
  initialCash: 45_000,
  initialInventory: 600,
  initialInTransitInventory: 600,
  initialDebt: 20_000,
  initialReputation: 75,
  initialFixedCost: 15_000,
  initialUnitCost: 18,
  initialBaseDemand: 1_000,
  /** Reference fair market price at initial unit cost (USD). */
  initialReferencePrice: 36,
  /** Price elasticity exponent: higher prices reduce demand nonlinearly. */
  priceElasticity: 1.65,
  /** Maximum demand boost multiplier cap from aggressive discounting. */
  maxPriceMultiplier: 2.2,
  /** Maximum demand lift from marketing at saturation (+45%). */
  maxMarketingLift: 0.45,
  /** Half-saturation spend for diminishing marketing returns (USD). */
  marketingHalfSaturation: 4_000,
  /** Price ratio above inflation-adjusted fair price before gouging penalty applies. */
  gougingThresholdRatio: 1.35,
  /** Reputation threshold at or below which customer trust collapses. */
  minSurvivalReputation: 5,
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

/**
 * Creates a fresh starting state at Month 1 before any turn has been executed.
 */
export function createInitialState(): GameState {
  return {
    month: 1,
    cash: SIMULATION_CONFIG.initialCash,
    inventory: SIMULATION_CONFIG.initialInventory,
    inTransitInventory: SIMULATION_CONFIG.initialInTransitInventory,
    debt: SIMULATION_CONFIG.initialDebt,
    reputation: SIMULATION_CONFIG.initialReputation,
    fixedCost: SIMULATION_CONFIG.initialFixedCost,
    unitCost: SIMULATION_CONFIG.initialUnitCost,
    baseDemand: SIMULATION_CONFIG.initialBaseDemand,
    isGameOver: false,
    history: [],
  };
}

/**
 * Computes effective monthly demand using price elasticity, diminishing-return marketing,
 * reputation feedback, macroeconomic demand index, and optional event multiplier.
 */
function calculateEffectiveDemand(
  baseDemand: number,
  price: number,
  unitCost: number,
  marketingBudget: number,
  reputation: number,
  macroDemandIndex: number,
  eventDemandMultiplier: number,
): { demand: number; priceRatio: number } {
  // Market's fair price benchmark drifts upward alongside unit-cost inflation.
  const inflationAdjustedFairPrice =
    SIMULATION_CONFIG.initialReferencePrice *
    (unitCost / SIMULATION_CONFIG.initialUnitCost);

  const safePrice = Math.max(1, price);
  const priceRatio = safePrice / Math.max(1, inflationAdjustedFairPrice);

  // Price elasticity: price above fair benchmark depresses demand; discounts lift demand up to a cap.
  const priceMultiplier = Math.min(
    SIMULATION_CONFIG.maxPriceMultiplier,
    Math.pow(priceRatio, -SIMULATION_CONFIG.priceElasticity),
  );

  // Marketing diminishing returns via Michaelis-Menten saturation curve.
  const safeMarketing = Math.max(0, marketingBudget);
  const marketingMultiplier =
    1 +
    SIMULATION_CONFIG.maxMarketingLift *
      (safeMarketing / (safeMarketing + SIMULATION_CONFIG.marketingHalfSaturation));

  // Reputation feedback loop: strong brand amplifies demand; eroded trust suppresses it.
  const normalizedRep = clamp(reputation, 0, 100) / SIMULATION_CONFIG.initialReputation;
  const reputationMultiplier = 0.15 + 0.85 * Math.pow(normalizedRep, 1.15);

  const rawDemand =
    baseDemand *
    Math.max(0, macroDemandIndex) *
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
 * Pure state transition advancing the simulation by one month.
 * Does not mutate the input state.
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

  // Sanitize player inputs to prevent invalid negative quantities/budgets.
  const sanitizedDecision: PlayerDecision = {
    price: Math.max(1, roundMoney(decision.price)),
    orderQty: Math.max(0, Math.round(decision.orderQty)),
    marketingBudget: Math.max(0, roundMoney(decision.marketingBudget)),
    loanDelta: roundMoney(decision.loanDelta),
  };

  // 1. Macroeconomic inflation shock increases unitCost and fixedCost each month.
  // Fixed overhead tracks headline CPI (CPIAUCSL MoM).
  // Unit cost blends coffee-shop commodity inputs (35% Arabica + 25% Dairy + 40% CPI)
  // when FRED commodity series are present, falling back to headline CPI otherwise.
  const fixedCostInflationFactor = 1 + macro.inflationRate / 100;
  const unitCostInflationPct =
    macro.arabicaChangeMoM !== undefined && macro.dairyCpiMoM !== undefined
      ? 0.35 * macro.arabicaChangeMoM +
        0.25 * macro.dairyCpiMoM +
        0.4 * macro.inflationRate
      : macro.inflationRate;
  const unitCostInflationFactor = 1 + unitCostInflationPct / 100;

  let currentUnitCost = state.unitCost * unitCostInflationFactor;
  let currentFixedCost = state.fixedCost * fixedCostInflationFactor;

  // Apply cost-side dilemma effects if any.
  if (choiceEffect?.unitCostMultiplier !== undefined) {
    currentUnitCost *= choiceEffect.unitCostMultiplier;
  }
  if (choiceEffect?.fixedCostMultiplier !== undefined) {
    currentFixedCost *= choiceEffect.fixedCostMultiplier;
  }
  if (choiceEffect?.fixedCostDelta !== undefined) {
    currentFixedCost += choiceEffect.fixedCostDelta;
  }

  currentUnitCost = Math.max(1, roundMoney(currentUnitCost));
  currentFixedCost = Math.max(0, roundMoney(currentFixedCost));

  // 2. Apply immediate balance-sheet dilemma shocks (cash, debt, reputation).
  const eventCashDelta = choiceEffect?.cashDelta ?? 0;
  const eventDebtDelta = choiceEffect?.debtDelta ?? 0;
  const eventReputationDelta = choiceEffect?.reputationDelta ?? 0;

  let workingDebt = Math.max(0, roundMoney(state.debt + eventDebtDelta));
  const preSaleReputation = clamp(state.reputation + eventReputationDelta, 0, 100);

  // 3. Process player loan decision (+ borrow, - repay capped at remaining debt).
  let netLoanCashFlow = 0;
  if (sanitizedDecision.loanDelta > 0) {
    workingDebt = roundMoney(workingDebt + sanitizedDecision.loanDelta);
    netLoanCashFlow = sanitizedDecision.loanDelta;
  } else if (sanitizedDecision.loanDelta < 0) {
    const repayment = Math.min(workingDebt, Math.abs(sanitizedDecision.loanDelta));
    workingDebt = roundMoney(workingDebt - repayment);
    netLoanCashFlow = -repayment;
  }

  // Monthly debt interest driven by annualized macro interest rate.
  const monthlyInterestRate = Math.max(0, macro.interestRate) / 100 / 12;
  const interestExpense = roundMoney(workingDebt * monthlyInterestRate);

  // 4. Time Delay (1-month lead time):
  // Last month's in-transit stock arrives now and joins sellable warehouse inventory.
  // This month's orderQty deducts cash immediately and becomes next month's inTransitInventory.
  const arrivingInventory = Math.max(
    0,
    Math.round(state.inTransitInventory + (choiceEffect?.inTransitInventoryDelta ?? 0)),
  );
  const availableInventory = Math.max(
    0,
    Math.round(state.inventory + arrivingInventory + (choiceEffect?.inventoryDelta ?? 0)),
  );
  const nextInTransitInventory = sanitizedDecision.orderQty;
  const orderCashOutflow = roundMoney(sanitizedDecision.orderQty * currentUnitCost);

  // 5. Demand model & sales fulfillment (capped by available inventory).
  const { demand, priceRatio } = calculateEffectiveDemand(
    state.baseDemand,
    sanitizedDecision.price,
    currentUnitCost,
    sanitizedDecision.marketingBudget,
    preSaleReputation,
    macro.demandIndex,
    choiceEffect?.demandMultiplier ?? 1,
  );

  const unitsSold = Math.min(demand, availableInventory);
  const unmetDemand = Math.max(0, demand - unitsSold);
  const endingInventory = availableInventory - unitsSold;

  // 6. Income statement & cash flow settlement.
  const revenue = roundMoney(unitsSold * sanitizedDecision.price);
  const cogs = roundMoney(unitsSold * currentUnitCost);
  const operatingExpenses = roundMoney(
    currentFixedCost + sanitizedDecision.marketingBudget,
  );
  const netProfit = roundMoney(revenue - cogs - operatingExpenses - interestExpense);

  const endingCash = roundMoney(
    state.cash +
      eventCashDelta +
      netLoanCashFlow +
      revenue -
      orderCashOutflow -
      operatingExpenses -
      interestExpense,
  );

  // 7. Feedback loop: Stockout penalty & reputation update.
  let reputationChange = 0;

  if (demand > 0 && unmetDemand > 0) {
    // Sharp penalty proportional to the share of unfulfilled customer demand.
    const unmetRatio = unmetDemand / demand;
    reputationChange -= 3 + 22 * unmetRatio;
  } else if (unitsSold > 0) {
    // Reliable fulfillment gradually builds brand trust.
    const marketingTrustBonus =
      sanitizedDecision.marketingBudget > 0
        ? 0.8 *
          (sanitizedDecision.marketingBudget /
            (sanitizedDecision.marketingBudget + SIMULATION_CONFIG.marketingHalfSaturation))
        : 0;
    reputationChange += 1.2 + marketingTrustBonus;
  }

  // Excessive pricing relative to inflation-adjusted fair value erodes goodwill.
  if (priceRatio > SIMULATION_CONFIG.gougingThresholdRatio) {
    const gougingPenalty = Math.min(
      6,
      (priceRatio - SIMULATION_CONFIG.gougingThresholdRatio) * 10,
    );
    reputationChange -= gougingPenalty;
  }

  const endingReputation = clamp(
    roundOneDecimal(preSaleReputation + reputationChange),
    0,
    100,
  );

  // 8. Game Over Check: insolvency, collapsed reputation, or end of Month 24.
  const isGameOver =
    endingCash <= 0 ||
    endingReputation <= SIMULATION_CONFIG.minSurvivalReputation ||
    currentMonth >= SIMULATION_CONFIG.totalMonths;

  const record: MonthlyRecord = {
    month: currentMonth,
    label: macro.label,
    decision: sanitizedDecision,
    macro,
    demand,
    unitsSold,
    unmetDemand,
    revenue,
    cogs,
    interestExpense,
    operatingExpenses,
    netProfit,
    endingCash,
    endingInventory,
    inTransitInventory: nextInTransitInventory,
    endingDebt: workingDebt,
    endingReputation,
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
    reputation: endingReputation,
    fixedCost: currentFixedCost,
    unitCost: currentUnitCost,
    baseDemand: state.baseDemand,
    isGameOver,
    history: [...state.history, record],
  };
}
