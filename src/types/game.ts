/**
 * Core TypeScript contracts for the 24-month turn-based business survival simulation.
 */

export type EndingRank = 'S' | 'A' | 'B' | 'C' | 'F';

/**
 * Decisions submitted by the player at the start of each monthly turn.
 */
export interface PlayerDecision {
  /** Selling price per unit (USD). */
  price: number;
  /** Units ordered this month (arrives next month via in-transit delay). */
  orderQty: number;
  /** Monthly marketing spend to boost customer demand (USD). */
  marketingBudget: number;
  /** Net change in loan principal: positive = borrow, negative = repay debt (USD). */
  loanDelta: number;
}

/**
 * Raw monthly record structure produced from FRED CSVs in src/data/scenarios.json.
 */
export interface FredRawMonth {
  month: number;
  date: string;
  dateLabel: string;
  cpiIndex: number;
  inflationMoM: number;
  inflationYoY: number;
  primeRate: number;
  arabicaCentsPerLb: number;
  arabicaChangeMoM: number;
  foodAwayFromHomeCpiMoM: number;
  dairyCpiMoM: number;
  unemploymentRate: number;
  consumerSentiment: number;
  realGdpGrowthQoQAnnualized: number;
  cdRate12mNational: number;
  headline: string;
  advisors: string[];
  explanation: string;
}

/**
 * Root JSON schema for src/data/scenarios.json built from official FRED data.
 */
export interface FredScenarioFile {
  scenarioId: string;
  label: string;
  note: string;
  sources: Record<string, string>;
  computedFields: Record<string, string>;
  months: FredRawMonth[];
}

/**
 * Normalized macroeconomic scenario ready for both the simulation engine and UI.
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
 * Monthly macroeconomic conditions driving costs, interest rates, and market demand.
 */
export interface MacroMonth {
  /** Simulation month number (1 to 24). */
  month: number;
  /** Display label for the period, e.g., "Jul 2021". */
  label: string;
  /** Monthly inflation rate as a percentage (e.g., 0.46 means 0.46% MoM). */
  inflationRate: number;
  /** Annualized borrowing interest rate as a percentage (e.g., 5.5 means 5.5% p.a.). */
  interestRate: number;
  /** Relative market demand multiplier (1.0 = neutral baseline). */
  demandIndex: number;
  /** Short macroeconomic news headline shown in the ticker. */
  headline: string;
  /** Optional ISO year-month string from FRED (e.g., "2021-07"). */
  date?: string;
  /** Optional headline CPI index level (CPIAUCSL). */
  cpiIndex?: number;
  /** Optional year-over-year CPI inflation rate (%). */
  inflationYoY?: number;
  /** Optional global Arabica coffee price (US cents/lb, PCOFFOTMUSDM). */
  arabicaCentsPerLb?: number;
  /** Optional month-over-month Arabica coffee price change (%). */
  arabicaChangeMoM?: number;
  /** Optional month-over-month Food Away From Home CPI change (%). */
  foodAwayFromHomeCpiMoM?: number;
  /** Optional month-over-month Dairy CPI change (%). */
  dairyCpiMoM?: number;
  /** Optional US unemployment rate (%, UNRATE). */
  unemploymentRate?: number;
  /** Optional University of Michigan Consumer Sentiment index (UMCSENT). */
  consumerSentiment?: number;
  /** Optional annualized real GDP QoQ growth rate (%, A191RL1Q225SBEA). */
  realGdpGrowthQoQAnnualized?: number;
  /** Optional national 12-month CD rate (%, NDR12MCD). */
  cdRate12mNational?: number;
  /** Optional advisor commentary snippets for UI display. */
  advisors?: string[];
  /** Optional educational explanation of the month's macro dynamics. */
  explanation?: string;
}

/**
 * Quantitative impacts applied to game state variables when a dilemma choice is selected.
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
  /** Immediate permanent change to monthly fixed operating cost (USD). */
  fixedCostDelta?: number;
  /** Multiplier applied to monthly fixed operating cost (e.g., 1.1 = +10%). */
  fixedCostMultiplier?: number;
  /** Multiplier applied to unit cost / COGS (e.g., 1.15 = +15%). */
  unitCostMultiplier?: number;
  /** Multiplier applied to base or monthly demand (e.g., 0.9 = -10%). */
  demandMultiplier?: number;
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
  /** Display label from the macroeconomic dataset (e.g., "Jan 2022"). */
  label: string;
  /** Player decisions executed during this month. */
  decision: PlayerDecision;
  /** Macroeconomic conditions active during this month. */
  macro: MacroMonth;
  /** Effective customer demand in units. */
  demand: number;
  /** Units actually sold (capped by available inventory). */
  unitsSold: number;
  /** Demand lost due to stockout. */
  unmetDemand: number;
  /** Gross sales revenue (USD). */
  revenue: number;
  /** Cost of goods sold (USD). */
  cogs: number;
  /** Monthly debt interest paid (USD). */
  interestExpense: number;
  /** Fixed cost + marketing expenses (USD). */
  operatingExpenses: number;
  /** Net profit or loss for the month (USD). */
  netProfit: number;
  /** Ending cash balance after the month settles (USD). */
  endingCash: number;
  /** Ending on-hand inventory after sales (units). */
  endingInventory: number;
  /** Units ordered this month that will arrive next month. */
  inTransitInventory: number;
  /** Ending debt balance (USD). */
  endingDebt: number;
  /** Ending reputation score (0-100). */
  endingReputation: number;
  /** Optional ID of a dilemma event triggered during this month. */
  triggeredEventId?: string;
  /** Optional ID of the choice selected for the triggered event. */
  selectedChoiceId?: string;
}

/**
 * Complete mutable/immutable state snapshot of the business simulation.
 */
export interface GameState {
  /** Current month (1 to 24; 25 or isGameOver when finished). */
  month: number;
  /** Available cash on hand (USD). */
  cash: number;
  /** Sellable stock currently in the warehouse (units). */
  inventory: number;
  /** Stock ordered last month that arrives next month (units). */
  inTransitInventory: number;
  /** Outstanding debt principal (USD). */
  debt: number;
  /** Customer & market trust score (0-100). */
  reputation: number;
  /** Monthly fixed overhead cost such as rent and payroll (USD). */
  fixedCost: number;
  /** Current procurement/production cost per unit (USD). */
  unitCost: number;
  /** Baseline monthly unit demand before price, marketing, reputation, and macro factors. */
  baseDemand: number;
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
