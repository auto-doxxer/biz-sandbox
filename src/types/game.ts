/**
 * Core TypeScript contracts (v0.2) for the 24-month coffee-shop business survival simulation
 * driven by 9 real US macroeconomic FRED indicators (Jul 2021 - Jun 2023).
 */

export type EndingRank = 'S' | 'A' | 'B' | 'C' | 'F';

export type GameMode = 'learner' | 'expert';

/**
 * Decisions submitted by the player at the start of each monthly turn.
 */
export interface PlayerDecision {
  /** Selling price per cup of coffee (USD). */
  price: number;
  /** Units (cup-equivalents of beans/dairy/cups) ordered this month; arrives next month. */
  orderQty: number;
  /** Monthly local marketing spend to boost customer foot traffic (USD). */
  marketingBudget: number;
  /** Net change in loan principal: positive = borrow (up to creditLimit), negative = repay (USD). */
  loanDelta: number;
  /** Optional headcount adjustment this month (+ hire, - lay off). Defaults to 0. */
  staffDelta?: number;
}

/**
 * Monthly macroeconomic data record matching 100% of fields in src/data/scenarios.json.
 */
export interface MacroMonth {
  /** Simulation month number (1 to 24). */
  month: number;
  /** ISO year-month string from FRED, e.g., "2021-07". */
  date: string;
  /** Display label for the period, e.g., "Jul 2021". */
  dateLabel: string;
  /** Headline Consumer Price Index level (CPIAUCSL). */
  cpiIndex: number;
  /** CPI month-over-month percentage change (%). */
  inflationMoM: number;
  /** CPI year-over-year percentage change (%). */
  inflationYoY: number;
  /** Bank Prime Loan Rate, annualized percentage (MPRIME, % p.a.). */
  primeRate: number;
  /** Global Arabica coffee commodity price, US cents per lb (PCOFFOTMUSDM). */
  arabicaCentsPerLb: number;
  /** Arabica coffee price month-over-month percentage change (%). */
  arabicaChangeMoM: number;
  /** CPI: Food Away from Home month-over-month percentage change (CUSR0000SEFV, %). */
  foodAwayFromHomeCpiMoM: number;
  /** CPI: Dairy and Related Products month-over-month percentage change (CUSR0000SEFJ, %). */
  dairyCpiMoM: number;
  /** US Unemployment Rate (UNRATE, %). */
  unemploymentRate: number;
  /** University of Michigan Consumer Sentiment index (UMCSENT). */
  consumerSentiment: number;
  /** Real GDP growth, % change from preceding quarter, annualized (A191RL1Q225SBEA). */
  realGdpGrowthQoQAnnualized: number;
  /** National Rate on 12-Month CDs (NDR12MCD, % p.a.). */
  cdRate12mNational: number;
  /** Narrative news headline shown in the ticker (may be empty prior to content fill). */
  headline: string;
  /** Optional advisor hints for the month. */
  advisors: string[];
  /** Optional educational explanation of the month's macroeconomic dynamics. */
  explanation: string;
}

/**
 * Root JSON schema for src/data/scenarios.json built from official FRED data.
 */
export interface MacroScenario {
  scenarioId: string;
  label: string;
  note: string;
  sources: Record<string, string>;
  computedFields: Record<string, string>;
  months: MacroMonth[];
}

/**
 * Effect scheduled to trigger automatically in a future simulation month.
 */
export interface DelayedEffect {
  /** Unique identifier for tracking and deduplication. */
  id: string;
  /** Simulation month number (1-24) when this effect fires. */
  triggerMonth: number;
  /** Human-readable description of the delayed consequence. */
  label: string;
  /** Quantitative impacts applied when triggerMonth arrives. */
  effects: EventEffect;
}

/**
 * Template for scheduling a delayed effect relative to the current month.
 */
export interface DelayedEffectTemplate {
  id: string;
  /** Number of months after the current month when the effect fires (e.g., 2 = +2 months). */
  delayMonths: number;
  label: string;
  effects: EventEffect;
}

/**
 * Quantitative impacts applied to game state variables when a dilemma choice or delayed effect fires.
 */
export interface EventEffect {
  /** Immediate change to cash balance (USD). */
  cashDelta?: number;
  /** Immediate change to on-hand inventory (units). */
  inventoryDelta?: number;
  /** Immediate change to incoming in-transit inventory (units). */
  inTransitInventoryDelta?: number;
  /** Immediate change to total debt (USD). */
  debtDelta?: number;
  /** Immediate change to brand reputation (-100 to +100, clamped to 0-100). */
  reputationDelta?: number;
  /** Immediate change to staff count (clamped to >= 1). */
  staffDelta?: number;
  /** Immediate permanent change to monthly fixed operating cost (USD). */
  fixedCostDelta?: number;
  /** Multiplier applied to monthly fixed operating cost (e.g., 1.1 = +10%). */
  fixedCostMultiplier?: number;
  /** Multiplier applied to unit cost / COGS (e.g., 1.15 = +15%). */
  unitCostMultiplier?: number;
  /** Multiplier applied to monthly customer demand (e.g., 0.9 = -10%). */
  demandMultiplier?: number;
  /** Immediate adjustment to active credit limit (USD). */
  creditLimitDelta?: number;
  /** Optional delayed consequences scheduled for future months. */
  scheduledDelayedEffects?: DelayedEffectTemplate[];
}

/**
 * Single selectable option inside a dilemma event card.
 */
export interface EventChoice {
  /** Unique identifier for this choice within the event. */
  id: string;
  /** Short action button label. */
  label: string;
  /** Concise explanation of the trade-off and expected impact. */
  summary: string;
  /** Effects applied to game state variables upon selection. */
  effects: EventEffect;
}

/**
 * Shock or strategic dilemma card triggered on a specific simulation month.
 */
export interface DilemmaEvent {
  /** Unique event identifier. */
  id: string;
  /** Month number (1-24) when this dilemma triggers. */
  triggerMonth: number;
  /** Card title shown to the player. */
  title: string;
  /** Narrative description of the business situation. */
  description: string;
  /** Available strategic choices for the player. */
  choices: EventChoice[];
}

/**
 * Historical snapshot recorded at the end of each simulated month.
 */
export interface MonthlyRecord {
  /** Month number (1-24). */
  month: number;
  /** Display label from the macroeconomic dataset (e.g., "Jul 2021"). */
  label: string;
  /** ISO year-month string (e.g., "2021-07"). */
  date: string;
  /** Player decisions executed during this month. */
  decision: PlayerDecision;
  /** Macroeconomic conditions active during this month. */
  macro: MacroMonth;
  /** Effective demand index derived from Consumer Sentiment & Real GDP. */
  demandIndex: number;
  /** Effective customer demand in cups. */
  demand: number;
  /** Maximum cups fulfillable given current staffCount & equipment. */
  serviceCapacity: number;
  /** Cups actually sold (capped by available inventory and staff service capacity). */
  unitsSold: number;
  /** Demand lost due to stockout or staffing bottleneck. */
  unmetDemand: number;
  /** Gross sales revenue (USD). */
  revenue: number;
  /** Cost of goods sold (USD). */
  cogs: number;
  /** Monthly debt interest paid (USD). */
  interestExpense: number;
  /** Fixed cost (rent + payroll) + marketing expenses (USD). */
  operatingExpenses: number;
  /** Net profit or loss for the month (USD). */
  netProfit: number;
  /** Unit cost per cup during this month (USD). */
  unitCost: number;
  /** Fixed operating cost during this month (USD). */
  fixedCost: number;
  /** Ending cash balance after the month settles (USD). */
  endingCash: number;
  /** Ending on-hand inventory after sales (units). */
  endingInventory: number;
  /** Units ordered this month that will arrive next month. */
  inTransitInventory: number;
  /** Ending debt balance (USD). */
  endingDebt: number;
  /** Active credit line limit during this month (USD). */
  creditLimit: number;
  /** Ending staff headcount. */
  staffCount: number;
  /** Ending reputation score (0-100). */
  endingReputation: number;
  /** Passive benchmark value of placing $25,000 into a 12-Month National CD (USD). */
  cdBenchmarkValue: number;
  /** IDs of delayed effects that fired during this month. */
  appliedDelayedEffectIds: string[];
  /** Optional ID of a dilemma event triggered during this month. */
  triggeredEventId?: string;
  /** Optional ID of the choice selected for the triggered event. */
  selectedChoiceId?: string;
}

/**
 * Complete state snapshot of the coffee-shop business survival simulation.
 */
export interface GameState {
  /** Current month (1 to 24; stays on final month when isGameOver is true). */
  month: number;
  /** Available cash on hand (USD). Starts at $25,000. */
  cash: number;
  /** Sellable stock currently in the coffee shop (cup-equivalent units). */
  inventory: number;
  /** Stock ordered last month that arrives next month (cup-equivalent units). */
  inTransitInventory: number;
  /** Outstanding debt principal (USD). Starts at $0. */
  debt: number;
  /** Maximum total debt allowed by lenders, tightened as Prime Rate rises (USD). */
  creditLimit: number;
  /** Customer & local community trust score (0-100). */
  reputation: number;
  /** Active barista/shop headcount. Starts at 4. */
  staffCount: number;
  /** Monthly fixed overhead cost: rent, utilities, and staff payroll (USD). */
  fixedCost: number;
  /** Current variable cost per cup: Arabica beans, dairy, cup/lid (USD). */
  unitCost: number;
  /** Local market fair coffee price benchmark tracking Food Away from Home CPI (USD). */
  marketReferencePrice: number;
  /** Baseline monthly unit demand in cups before price, marketing, reputation, and macro factors. */
  baseDemand: number;
  /** Difficulty / simulation mode ('learner' | 'expert'). */
  mode: GameMode;
  /** Time Loop iteration counter. Starts at 1 and increments on startNextLoop(). */
  runNumber: number;
  /** Cumulative benchmark value of putting $25,000 into National 12-Month CDs (USD). */
  cdBenchmarkValue: number;
  /** Whether the shop has invested in the Hale Espresso commercial machine upgrade. */
  hasHaleEspresso: boolean;
  /** Queue of scheduled delayed effects waiting to fire on future months. */
  delayedEffects: DelayedEffect[];
  /** Whether the run has ended (bankruptcy, collapse, or completed month 24). */
  isGameOver: boolean;
  /** Chronological recap of completed months. */
  history: MonthlyRecord[];
}

/**
 * Final outcome profile evaluated when the simulation concludes.
 */
export interface EndingResult {
  /** Unique ending identifier. */
  id: string;
  /** Display title of the ending. */
  title: string;
  /** Overall CEO performance grade. */
  rank: EndingRank;
  /** Short leadership archetype badge. */
  archetype: string;
  /** Narrative summary explaining how the business ended up here. */
  summary: string;
  /** Practical financial or operational takeaway for the player. */
  keyLesson: string;
}
