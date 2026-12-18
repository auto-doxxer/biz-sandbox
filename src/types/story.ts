import type { EndingRank, GameMode, MacroMonth } from './game.ts';

export type CharacterId = 'maya' | 'hale' | 'jake' | 'rosa' | 'dev' | 'boss' | 'sam' | 'mom' | 'dad';

export interface DialogueReplyOption {
  id: string;
  label: string;
  /** Short hint shown beneath the button (e.g., paid advice cost or free banter note). */
  description?: string;
  /** Optional paid advisor unlock executed when picking this dialogue option. */
  action?: 'pay-hale' | 'pay-jake' | 'free';
  /** Dynamic follow-up lines injected into the live conversation immediately after selection. */
  followUp?: DialogueLine[];
}

export interface DialogueLine {
  speaker: CharacterId;
  stageDirection?: string;
  text: string;
  /** Optional interactive player replies displayed once this line finishes typing. */
  replies?: DialogueReplyOption[];
  /** When true, advancing past this line pops open the Morning Café TV broadcast (e.g. Month 1 Hale cue). */
  triggerTvOverlay?: boolean;
}

export interface GlossaryTerm {
  id: string;
  term: string;
  bossQuestion: string;
  haleDefinition: string;
}

export interface StoryOptionEffect {
  cashDelta?: number;
  depositsDelta?: number;
  debtDelta?: number;
  reputationDelta?: number;
  staffDelta?: number;
  /** Ongoing monthly profit adjustment in USD/month for specified duration (or until end). */
  monthlyProfitDelta?: number;
  monthlyProfitDuration?: number;
  /** Immediate menu price updates shown on the cafe chalkboard. */
  lattePriceDelta?: number;
  muffinPriceDelta?: number;
  dripPriceDelta?: number;
  /** Future commitment deduction applied to final Shop Valuation (e.g., bad lease). */
  futureCommitmentDelta?: number;
  /** Variable-rate loan flag or fixed-rate loan monthly payment. */
  loanType?: 'variable' | 'fixed' | 'none';
  setFlag?: string;
  delayedSummary?: string;
}

export interface StoryChoice {
  id: string;
  tag: string;
  title: string;
  description: string;
  quality: 'correct' | 'neutral' | 'trap';
  /** Which advisor recommended this choice, if any, for post-mortem accuracy tracking. */
  alignedAdvisor?: 'hale' | 'jake' | 'maya';
  effects: StoryOptionEffect;
  outcomeNote: string;
}

export interface NapkinMathChallenge {
  type: 'napkin' | 'quiz';
  title: string;
  introLine: string;
  formula?: string;
  facts?: Array<{ label: string; value: string }>;
  jakeDistractor?: string;
  question: string;
  options: Array<{
    id: string;
    label: string;
    sublabel?: string;
    correct: boolean;
    halfCorrect?: boolean;
    haleReaction: string;
  }>;
  conceptName: string;
}

export interface PhoneCheckIn {
  caller: 'Dad' | 'Mom';
  messages: Array<{ sender: 'Dad' | 'Mom'; text: string; time: string }>;
  options: Array<{
    id: string;
    text: string;
    trustDelta: number;
    quality: 'correct' | 'half' | 'wrong';
    replyNote: string;
  }>;
  conceptName: string;
}

export interface MonthScript {
  month: number;
  title: string;
  tvHeadline: string;
  isRandomEvent?: boolean;
  dialogue: DialogueLine[];
  haleShortLine?: string;
  halePaidExplanation?: string;
  haleRight?: boolean;
  jakeShortLine?: string;
  jakePaidTake?: string;
  jakeRight?: boolean;
  challenge?: NapkinMathChallenge;
  /** Standard decision cards (shuffled in UI without A/B/C labels). */
  choices?: StoryChoice[];
  /** Conditional decision variant when a flag is set (e.g., M15 variableLoan, M16 lockedBeans12). */
  variantFlag?: string;
  variantDialogue?: DialogueLine[];
  variantChoices?: StoryChoice[];
  phoneCheckIn?: PhoneCheckIn;
}

export interface StoryCallback {
  flag: string;
  month: number;
  speaker: CharacterId;
  line: string;
}

export interface LearnerEnding {
  id:
    | 'resilient-titan'
    | 'steady-survivor'
    | 'debt-zombie'
    | 'acquired-by-competitor'
    | 'cash-crunch'
    | 'reputation-collapse'
    | 'family-takeover';
  title: string;
  rank: EndingRank;
  passed: boolean;
  quote: string;
  takeaway: string;
  epilogue2024: string;
}

export interface DecisionLogItem {
  month: number;
  label: string;
  title: string;
  choiceTitle: string;
  quality: 'correct' | 'neutral' | 'trap';
  dollarImpact: number;
  note: string;
}

export interface LearnerMonthRecord {
  month: number;
  dateLabel: string;
  macro: MacroMonth;
  revenue: number;
  costs: number;
  netProfit: number;
  endingCash: number;
  endingDeposits: number;
  endingDebt: number;
  endingReputation: number;
  endingTrust: number;
}

export interface ActiveModifier {
  id: string;
  label: string;
  monthlyDelta: number;
  remainingMonths: number;
}

export interface LoopMemory {
  runNumber: number;
  endingTitle: string;
  rank: EndingRank;
  finalNetWorth: number;
  decisionQualityPct: number;
  topLessons: string[];
}

export interface LearnerGameState {
  phase: 'title' | 'opening' | 'playing' | 'ended';
  mode: GameMode;
  runNumber: number;
  month: number;
  cash: number;
  deposits: number;
  debt: number;
  reputation: number;
  parentsTrust: number;
  staffCount: number;
  halePrice: number;
  menuPrices: {
    latte: number;
    drip: number;
    muffin: number;
  };
  loanType: 'none' | 'variable' | 'fixed';
  futureCommitments: number;
  flags: Record<string, boolean>;
  modifiers: ActiveModifier[];
  // Per-month interaction flags
  dialogueIndex: number;
  tvOpenedThisMonth: boolean;
  halePaidThisMonth: boolean;
  jakePaidThisMonth: boolean;
  challengeCompletedThisMonth: boolean;
  challengeFeedback?: string;
  decisionMadeThisMonth: boolean;
  phoneCompletedThisMonth: boolean;
  phoneFeedback?: string;
  lastMonthOutcome?: string;
  // Tracking for Post-Mortem & Valuation
  decisionPointsEarned: number;
  decisionPointsPossible: number;
  napkinCorrectCount: number;
  haleFollowedCount: number;
  haleFollowedRightCount: number;
  jakeFollowedCount: number;
  jakeFollowedRightCount: number;
  paidJakeCount: number;
  ignoredHaleStreak: number;
  conceptsMastered: string[];
  decisionLog: DecisionLogItem[];
  delayedEffectsNotes: string[];
  history: LearnerMonthRecord[];
  previousRunCashSeries: Array<{ month: number; cash: number }>;
  memories: LoopMemory[];
  ending?: LearnerEnding;
}
