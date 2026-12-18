import { loadDefaultScenario } from './scenarioLoader.ts';
import {
  EPILOGUES_BY_RANK,
  MONTH_SCRIPTS,
  STORY_CALLBACKS,
} from '../data/storyScript.ts';
import {
  buildTimeLoopAwakeningDialogue,
  ENHANCED_MONTH_DIALOGUES,
  ENHANCED_PHONE_CHECKINS,
  ENHANCED_VARIANT_DIALOGUES,
} from '../data/dialogueBeats.ts';
import type { EndingRank, GameMode, MacroMonth, MacroScenario } from '../types/game.ts';
import type {
  ActiveModifier,
  DecisionLogItem,
  DialogueLine,
  DialogueReplyOption,
  LearnerEnding,
  LearnerGameState,
  LearnerMonthRecord,
  LoopMemory,
  MonthScript,
  PhoneCheckIn,
  StoryChoice,
} from '../types/story.ts';

export const STARTING_CASH = 25000;
/** $25,000 adjusted by cumulative Jun 2021 -> Jun 2023 CPI (+12.33%). */
export const INFLATION_TARGET_REAL_NET_WORTH = 28083;
/** Inflation-adjusted starting valuation benchmark from Kendrick's script. */
export const SHOP_BENCHMARK_VALUE = 95500;
export const JAKE_ADVICE_PRICE = 50;
export const INITIAL_HALE_PRICE = 150;
export const MIN_HALE_PRICE = 50;

// Baseline FRED Jul 2021 anchors (used to compute relative index pressure)
const BASE_CPI_JUL_2021 = 271.764;
const BASE_ARABICA_JUL_2021 = 199.32;
const FIXED_LOAN_APR = 4.5;

let cachedScenario: MacroScenario | null = null;

export function getLearnerScenario(): MacroScenario {
  if (!cachedScenario) {
    cachedScenario = loadDefaultScenario();
  }
  return cachedScenario;
}

export function getMacroMonth(month: number): MacroMonth {
  const scenario = getLearnerScenario();
  const idx = Math.max(0, Math.min(scenario.months.length - 1, month - 1));
  return scenario.months[idx];
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function roundMoney(value: number): number {
  return Math.round(value);
}

/**
 * Splitmix32 deterministic PRNG for balanced, unbiased option shuffling.
 * Ensures correct answers vary evenly across Left (0), Middle (1), and Right (2).
 */
export function shuffleDeterministic<T>(items: readonly T[], seedInput: number): T[] {
  const arr = [...items];
  if (arr.length <= 1) return arr;

  let z = (seedInput | 0) + 0x9e3779b9;
  const nextRand = () => {
    z = (z + 0x9e3779b9) | 0;
    let t = Math.imul(z ^ (z >>> 16), 0x85ebca6b);
    t = Math.imul(t ^ (t >>> 13), 0xc2b2ae35);
    return ((t ^ (t >>> 16)) >>> 0) / 4294967296;
  };

  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/**
 * Computes what $25,000 placed into a 12-Month National CD would be worth
 * by the given simulation month using real FRED NDR12MCD rates.
 */
export function computeCdBenchmarkAtMonth(monthsCompleted: number): number {
  const scenario = getLearnerScenario();
  let value = STARTING_CASH;
  const count = Math.min(monthsCompleted, scenario.months.length);
  for (let i = 0; i < count; i++) {
    const rate = scenario.months[i].cdRate12mNational;
    value *= 1 + rate / 100 / 12;
  }
  return roundMoney(value);
}

export function createLearnerState(
  mode: GameMode = 'learner',
  runNumber = 1,
  carryOver?: {
    memories?: LoopMemory[];
    previousRunCashSeries?: Array<{ month: number; cash: number }>;
  },
): LearnerGameState {
  const isLoop = runNumber > 1;
  return {
    phase: isLoop ? 'playing' : 'title',
    mode,
    runNumber,
    month: 1,
    cash: STARTING_CASH,
    deposits: 0,
    debt: 0,
    reputation: 75,
    parentsTrust: 60,
    staffCount: 4,
    halePrice: INITIAL_HALE_PRICE,
    menuPrices: {
      latte: 5.0,
      drip: 3.25,
      muffin: 4.0,
    },
    loanType: 'none',
    futureCommitments: 0,
    flags: isLoop ? { loopRun2: true } : {},
    modifiers: [],
    dialogueIndex: 0,
    tvOpenedThisMonth: false,
    halePaidThisMonth: false,
    jakePaidThisMonth: false,
    challengeCompletedThisMonth: false,
    decisionMadeThisMonth: false,
    phoneCompletedThisMonth: false,
    decisionPointsEarned: 0,
    decisionPointsPossible: 0,
    napkinCorrectCount: 0,
    haleFollowedCount: 0,
    haleFollowedRightCount: 0,
    jakeFollowedCount: 0,
    jakeFollowedRightCount: 0,
    paidJakeCount: 0,
    ignoredHaleStreak: 0,
    conceptsMastered: [],
    decisionLog: [],
    delayedEffectsNotes: [],
    history: [],
    previousRunCashSeries: carryOver?.previousRunCashSeries ?? [],
    memories: carryOver?.memories ?? [],
  };
}

export function openLetterFromTitle(state: LearnerGameState): LearnerGameState {
  return {
    ...state,
    phase: 'opening',
  };
}

export function startGameFromOpening(state: LearnerGameState): LearnerGameState {
  return {
    ...state,
    phase: 'playing',
  };
}

export function getActiveMonthScript(state: LearnerGameState): MonthScript {
  const found = MONTH_SCRIPTS.find((m) => m.month === state.month);
  return found ?? MONTH_SCRIPTS[MONTH_SCRIPTS.length - 1];
}

export function getActivePhoneCheckIn(state: LearnerGameState): PhoneCheckIn | undefined {
  const enhanced = ENHANCED_PHONE_CHECKINS[state.month];
  if (enhanced) return enhanced;
  return getActiveMonthScript(state).phoneCheckIn;
}

/**
 * Returns the full interactive Visual Novel dialogue script for the current month:
 * 1. Enhanced multi-character script with inline player banter replies
 * 2. Any triggered Story Callbacks from earlier decisions / Time Loops
 * 3. An inline Paid Advice choice beat (Hale $150->$50 and/or Jake $50) when offered,
 *    so the player never needs a separate "Advisors" button.
 */
export function getActiveDialogue(state: LearnerGameState): DialogueLine[] {
  const script = getActiveMonthScript(state);

  const variant = ENHANCED_VARIANT_DIALOGUES[state.month];
  const useEnhancedVariant = Boolean(variant && state.flags[variant.flag]);

  const baseLines: DialogueLine[] = useEnhancedVariant
    ? variant.lines.map((l) => ({ ...l }))
    : ENHANCED_MONTH_DIALOGUES[state.month]
      ? ENHANCED_MONTH_DIALOGUES[state.month].map((l) => ({ ...l }))
      : script.dialogue.map((l) => ({ ...l }));

  const callbacks: DialogueLine[] = STORY_CALLBACKS.filter(
    (cb) =>
      cb.month === state.month &&
      Boolean(state.flags[cb.flag]) &&
      !(state.month === 1 && state.runNumber > 1 && cb.flag === 'loopRun2'),
  ).map((cb) => ({
    speaker: cb.speaker,
    stageDirection: 'Callback from earlier choice',
    text: cb.line,
  }));

  // On Time Loop Run #2+ Month 1, seamlessly bridge from the Awakening + Hale TV cue
  // straight into the Brazil Frost supplier crisis (skipping Run #1's "Morning, boss" + TV tutorial!).
  const effectiveBaseLines: DialogueLine[] =
    state.month === 1 && state.runNumber > 1
      ? baseLines.slice(4)
      : baseLines;

  const loopIntro: DialogueLine[] =
    state.month === 1 && state.runNumber > 1
      ? buildTimeLoopAwakeningDialogue(state.runNumber)
      : [];

  const combined: DialogueLine[] = [...loopIntro, ...effectiveBaseLines, ...callbacks];

  // Append inline Paid Advice prompt whenever Hale or Jake offers a breakdown this month
  const hasHalePaid = Boolean(script.halePaidExplanation);
  const hasJakePaid = Boolean(script.jakePaidTake);

  if (hasHalePaid || hasJakePaid) {
    const adviceReplies: DialogueReplyOption[] = [];

    if (hasHalePaid) {
      adviceReplies.push({
        id: `m${state.month}-ask-hale`,
        label: `“Can you explain more, Hale?”`,
        description: `Pay $${state.halePrice} · Hale’s deep macro & long-term cycle breakdown`,
        action: 'pay-hale',
        followUp: [
          {
            speaker: 'hale',
            stageDirection: 'setting down his espresso cup to explain carefully',
            text: script.halePaidExplanation!,
          },
        ],
      });
    }

    if (hasJakePaid) {
      adviceReplies.push({
        id: `m${state.month}-ask-jake`,
        label: `“Let’s hear your angle, Jake.”`,
        description: `Pay $${JAKE_ADVICE_PRICE} · Jake’s bold street-level take (cheap & fast)`,
        action: 'pay-jake',
        followUp: [
          {
            speaker: 'jake',
            stageDirection: 'leaning in with total confidence',
            text: script.jakePaidTake!,
          },
        ],
      });
    }

    adviceReplies.push({
      id: `m${state.month}-skip-advice`,
      label: `“Got it — I’ll make the call myself.”`,
      description: 'Free · Save your cash and weigh the facts directly',
      action: 'free',
    });

    // Attach to the last line if it doesn't already have replies; otherwise add a short bridge prompt
    const lastIdx = combined.length - 1;
    if (lastIdx >= 0 && !combined[lastIdx].replies) {
      combined[lastIdx] = {
        ...combined[lastIdx],
        replies: adviceReplies,
      };
    } else {
      combined.push({
        speaker: 'maya',
        stageDirection: 'glancing between Hale, Jake, and you',
        text: 'Want to pay for a deeper breakdown before you decide, boss?',
        replies: adviceReplies,
      });
    }
  }

  return combined;
}

/**
 * Returns this month's decision cards in a balanced deterministic shuffle
 * (no A/B/C labels shown in the UI; correct answer varies evenly across positions).
 */
export function getShuffledChoices(
  state: LearnerGameState,
  scriptOverride?: MonthScript,
): StoryChoice[] {
  const script = scriptOverride ?? getActiveMonthScript(state);
  const useVariant =
    Boolean(script.variantFlag) &&
    Boolean(state.flags[script.variantFlag ?? '']) &&
    Boolean(script.variantChoices && script.variantChoices.length > 0);

  const raw = useVariant ? script.variantChoices! : (script.choices ?? []);
  return shuffleDeterministic(raw, state.month * 7919 + state.runNumber * 104729 + 31337);
}

export function markTvOpened(state: LearnerGameState): LearnerGameState {
  if (state.tvOpenedThisMonth) return state;
  return { ...state, tvOpenedThisMonth: true };
}

export function advanceDialogue(state: LearnerGameState): LearnerGameState {
  return {
    ...state,
    dialogueIndex: state.dialogueIndex + 1,
  };
}

export function setDialogueIndex(state: LearnerGameState, index: number): LearnerGameState {
  return {
    ...state,
    dialogueIndex: Math.max(0, index),
  };
}

export function payForHaleExplanation(state: LearnerGameState): LearnerGameState {
  if (state.halePaidThisMonth || state.cash < state.halePrice) return state;
  return {
    ...state,
    cash: roundMoney(state.cash - state.halePrice),
    halePaidThisMonth: true,
    ignoredHaleStreak: 0,
  };
}

export function payForJakeTake(state: LearnerGameState): LearnerGameState {
  if (state.jakePaidThisMonth || state.cash < JAKE_ADVICE_PRICE) return state;
  return {
    ...state,
    cash: roundMoney(state.cash - JAKE_ADVICE_PRICE),
    jakePaidThisMonth: true,
    paidJakeCount: state.paidJakeCount + 1,
  };
}

export function submitChallengeAnswer(
  state: LearnerGameState,
  optionId: string,
): LearnerGameState {
  if (state.challengeCompletedThisMonth) return state;
  const script = getActiveMonthScript(state);
  const challenge = script.challenge;
  if (!challenge) return state;

  const option = challenge.options.find((o) => o.id === optionId);
  if (!option) return state;

  const earned = option.correct ? 1 : option.halfCorrect ? 0.5 : 0;
  const nextHalePrice =
    challenge.type === 'quiz' && option.correct
      ? Math.max(MIN_HALE_PRICE, state.halePrice - 50)
      : state.halePrice;

  const nextNapkinCorrect =
    challenge.type === 'napkin' && option.correct
      ? state.napkinCorrectCount + 1
      : state.napkinCorrectCount;

  const nextFlags = { ...state.flags };
  if (nextNapkinCorrect >= 3) {
    nextFlags.napkinPerfect = true;
  }

  const nextConcepts =
    (option.correct || option.halfCorrect) &&
    !state.conceptsMastered.includes(challenge.conceptName)
      ? [...state.conceptsMastered, challenge.conceptName]
      : state.conceptsMastered;

  return {
    ...state,
    halePrice: nextHalePrice,
    napkinCorrectCount: nextNapkinCorrect,
    flags: nextFlags,
    decisionPointsEarned: state.decisionPointsEarned + earned,
    decisionPointsPossible: state.decisionPointsPossible + 1,
    conceptsMastered: nextConcepts,
    challengeCompletedThisMonth: true,
    challengeFeedback: option.haleReaction,
  };
}

export function submitPhoneAnswer(
  state: LearnerGameState,
  optionId: string,
): LearnerGameState {
  if (state.phoneCompletedThisMonth) return state;
  const phone = getActivePhoneCheckIn(state);
  if (!phone) return state;

  const option = phone.options.find((o) => o.id === optionId);
  if (!option) return state;

  const nextTrust = clamp(state.parentsTrust + option.trustDelta, 0, 100);
  const earned = option.quality === 'correct' ? 1 : option.quality === 'half' ? 0.5 : 0;
  const nextConcepts =
    option.quality !== 'wrong' && !state.conceptsMastered.includes(phone.conceptName)
      ? [...state.conceptsMastered, phone.conceptName]
      : state.conceptsMastered;

  let nextState: LearnerGameState = {
    ...state,
    parentsTrust: nextTrust,
    decisionPointsEarned: state.decisionPointsEarned + earned,
    decisionPointsPossible: state.decisionPointsPossible + 1,
    conceptsMastered: nextConcepts,
    phoneCompletedThisMonth: true,
    phoneFeedback: option.replyNote,
  };

  if (nextTrust <= 10) {
    nextState = {
      ...nextState,
      phase: 'ended',
      ending: evaluateLearnerEnding(nextState),
    };
  }

  return nextState;
}

/**
 * Calibrated coffee-shop economics driven by the 9 real FRED series:
 * - Jul 2021 baseline profit starts around ~$1,300/month (not effortless $3,500+/mo).
 * - 2021-2022 macro inflation (Arabica +46%, CPI +9%, tight UNRATE 3.5%, Sentiment 50.0)
 *   genuinely squeezes margins unless the player makes thoughtful pricing & cost calls.
 * - Eliminates double-counting between chalkboard menuPrices and decision monthlyProfitDelta.
 */
export function estimateMonthlyEconomics(
  state: LearnerGameState,
  macro: MacroMonth,
): {
  revenue: number;
  ingredientCost: number;
  rentAndOverhead: number;
  payrollCost: number;
  interestExpense: number;
  modifierNet: number;
  cdYield: number;
  totalCosts: number;
  operatingProfit: number;
} {
  // Subtle secondary volume/ticket response to chalkboard prices (primary profit delta lives in modifiers)
  const priceIndex =
    (state.menuPrices.latte / 5.0) * 0.65 +
    (state.menuPrices.drip / 3.25) * 0.2 +
    (state.menuPrices.muffin / 4.0) * 0.15;
  const subtlePriceFactor = 1 + (priceIndex - 1) * 0.15;

  // Consumer sentiment & reputation drive foot traffic (sentiment plunging 81 -> 50 meaningfully bites)
  const sentimentFactor = 0.85 + ((macro.consumerSentiment - 50) / 100) * 0.48;
  const reputationFactor = 0.62 + (state.reputation / 100) * 0.5067; // 1.00 at rep 75
  const staffCapacityFactor = Math.min(1.12, 0.56 + state.staffCount * 0.11); // 1.00 at 4 staff

  const baseRevenue = 23150;
  const revenue = roundMoney(
    baseRevenue * subtlePriceFactor * sentimentFactor * reputationFactor * staffCapacityFactor,
  );

  // Ingredient cost tracks Arabica commodity index & dairy inflation directly
  const cpiRatio = macro.cpiIndex / BASE_CPI_JUL_2021;
  const arabicaRatio = macro.arabicaCentsPerLb / BASE_ARABICA_JUL_2021;
  const dairyBoost = 1 + Math.max(0, macro.dairyCpiMoM) * 0.025;
  const ingredientCost = roundMoney(
    5850 * (0.4 + 0.6 * arabicaRatio) * dairyBoost * (0.65 + 0.35 * staffCapacityFactor),
  );

  // Rent & utilities track headline CPI
  const rentAndOverhead = roundMoney(7050 * Math.pow(cpiRatio, 1.05));

  // Payroll tracks headcount + tight labor market pressure (UNRATE < 5.2%)
  const laborPressure = 1 + Math.max(0, 5.2 - macro.unemploymentRate) * 0.048;
  const payrollCost = roundMoney(state.staffCount * 1925 * laborPressure);

  // Debt interest: variable loans jump with FRED Prime Rate; fixed loans stay locked
  const effectiveApr =
    state.loanType === 'variable' ? macro.primeRate + 2.75 : FIXED_LOAN_APR + 3.0;
  const interestExpense =
    state.debt > 0 ? roundMoney(state.debt * (effectiveApr / 100 / 12)) : 0;

  // Active ongoing decision modifiers
  const modifierNet = roundMoney(
    state.modifiers.reduce((sum, mod) => sum + mod.monthlyDelta, 0),
  );

  // CD deposit interest earned this month
  const cdYield =
    state.deposits > 0
      ? roundMoney(state.deposits * (macro.cdRate12mNational / 100 / 12))
      : 0;

  const totalCosts = ingredientCost + rentAndOverhead + payrollCost + interestExpense;
  const operatingProfit = revenue - totalCosts + modifierNet + cdYield;

  return {
    revenue,
    ingredientCost,
    rentAndOverhead,
    payrollCost,
    interestExpense,
    modifierNet,
    cdYield,
    totalCosts,
    operatingProfit,
  };
}

/**
 * Applies the player's chosen monthly Decision Card, settles the month's real
 * FRED-driven P&L, updates advisor & post-mortem metrics, and checks immediate fail rules.
 */
export function applyMonthlyDecision(
  state: LearnerGameState,
  choiceId: string,
): LearnerGameState {
  if (state.decisionMadeThisMonth || state.phase !== 'playing') return state;

  const script = getActiveMonthScript(state);
  const availableChoices = getShuffledChoices(state, script);
  const choice = availableChoices.find((c) => c.id === choiceId);
  if (!choice) return state;

  const macro = getMacroMonth(state.month);
  const effects = choice.effects;

  const nextMenuPrices = {
    latte: Number(Math.max(2.5, state.menuPrices.latte + (effects.lattePriceDelta ?? 0)).toFixed(2)),
    drip: Number(Math.max(1.5, state.menuPrices.drip + (effects.dripPriceDelta ?? 0)).toFixed(2)),
    muffin: Number(Math.max(2.0, state.menuPrices.muffin + (effects.muffinPriceDelta ?? 0)).toFixed(2)),
  };

  const nextStaff = Math.max(1, state.staffCount + (effects.staffDelta ?? 0));
  const nextReputation = clamp(state.reputation + (effects.reputationDelta ?? 0), 0, 100);
  const nextLoanType = effects.loanType ?? state.loanType;

  // Handle debt changes carefully (never let debt go negative or overpay phantom debt)
  let nextDebt = state.debt;
  let adjustedCashDelta = effects.cashDelta ?? 0;
  if (typeof effects.debtDelta === 'number') {
    if (effects.debtDelta < 0) {
      const requestedPayoff = Math.abs(effects.debtDelta);
      const actualPayoff = Math.min(state.debt, requestedPayoff);
      nextDebt = state.debt - actualPayoff;
      if (adjustedCashDelta < 0 && actualPayoff < requestedPayoff) {
        const unused = requestedPayoff - actualPayoff;
        adjustedCashDelta = Math.min(0, adjustedCashDelta + unused);
      }
    } else {
      nextDebt = state.debt + effects.debtDelta;
    }
  }

  const nextDeposits = Math.max(0, state.deposits + (effects.depositsDelta ?? 0));
  const nextFutureCommitments = Math.max(
    0,
    state.futureCommitments + (effects.futureCommitmentDelta ?? 0),
  );

  const updatedModifiers: ActiveModifier[] = state.modifiers
    .map((m) => ({ ...m, remainingMonths: m.remainingMonths - 1 }))
    .filter((m) => m.remainingMonths > 0);

  if (effects.monthlyProfitDelta && effects.monthlyProfitDelta !== 0) {
    updatedModifiers.push({
      id: `${choice.id}-m${state.month}`,
      label: choice.title,
      monthlyDelta: effects.monthlyProfitDelta,
      remainingMonths: effects.monthlyProfitDuration ?? 24,
    });
  }

  const stateForEcon: LearnerGameState = {
    ...state,
    menuPrices: nextMenuPrices,
    staffCount: nextStaff,
    reputation: nextReputation,
    debt: nextDebt,
    deposits: nextDeposits,
    loanType: nextLoanType,
    modifiers: updatedModifiers,
  };

  const econ = estimateMonthlyEconomics(stateForEcon, macro);

  // Scheduled principal amortization on active 5-year equipment loans (~$280/mo)
  const scheduledPrincipal = nextDebt > 0 ? Math.min(nextDebt, 280) : 0;
  const endingDebtAfterAmort = nextDebt - scheduledPrincipal;

  const endingDeposits = nextDeposits + econ.cdYield;
  const endingCash = roundMoney(
    state.cash + econ.operatingProfit - econ.cdYield - scheduledPrincipal + adjustedCashDelta,
  );

  const nextFlags = { ...state.flags };
  if (effects.setFlag) {
    nextFlags[effects.setFlag] = true;
  }

  const earnedPoints =
    choice.quality === 'correct' ? 1 : choice.quality === 'neutral' ? 0.5 : 0;

  const haleFollowedCount =
    state.haleFollowedCount + (choice.alignedAdvisor === 'hale' ? 1 : 0);
  const haleFollowedRightCount =
    state.haleFollowedRightCount +
    (choice.alignedAdvisor === 'hale' && choice.quality === 'correct' ? 1 : 0);
  const jakeFollowedCount =
    state.jakeFollowedCount + (choice.alignedAdvisor === 'jake' ? 1 : 0);
  const jakeFollowedRightCount =
    state.jakeFollowedRightCount +
    (choice.alignedAdvisor === 'jake' && choice.quality === 'correct' ? 1 : 0);

  const ignoredHaleStreak = state.halePaidThisMonth ? 0 : state.ignoredHaleStreak + 1;

  const monthRecord: LearnerMonthRecord = {
    month: state.month,
    dateLabel: macro.dateLabel,
    macro,
    revenue: econ.revenue,
    costs: econ.totalCosts,
    netProfit: econ.operatingProfit,
    endingCash,
    endingDeposits,
    endingDebt: endingDebtAfterAmort,
    endingReputation: nextReputation,
    endingTrust: state.parentsTrust,
  };

  const estimatedDollarImpact = roundMoney(
    adjustedCashDelta +
      (effects.monthlyProfitDelta ?? 0) *
        Math.min(effects.monthlyProfitDuration ?? 12, 24 - state.month + 1) -
      (effects.futureCommitmentDelta ?? 0),
  );

  const logEntry: DecisionLogItem = {
    month: state.month,
    label: macro.dateLabel,
    title: script.title,
    choiceTitle: choice.title,
    quality: choice.quality,
    dollarImpact: estimatedDollarImpact,
    note: choice.outcomeNote,
  };

  const nextDelayedNotes = effects.delayedSummary
    ? [...state.delayedEffectsNotes, `Month ${state.month} (${macro.dateLabel}): ${effects.delayedSummary}`]
    : state.delayedEffectsNotes;

  let nextState: LearnerGameState = {
    ...state,
    cash: endingCash,
    deposits: endingDeposits,
    debt: endingDebtAfterAmort,
    reputation: nextReputation,
    staffCount: nextStaff,
    menuPrices: nextMenuPrices,
    loanType: nextLoanType,
    futureCommitments: nextFutureCommitments,
    flags: nextFlags,
    modifiers: updatedModifiers,
    decisionMadeThisMonth: true,
    lastMonthOutcome: choice.outcomeNote,
    decisionPointsEarned: state.decisionPointsEarned + earnedPoints,
    decisionPointsPossible: state.decisionPointsPossible + 1,
    haleFollowedCount,
    haleFollowedRightCount,
    jakeFollowedCount,
    jakeFollowedRightCount,
    ignoredHaleStreak,
    decisionLog: [...state.decisionLog, logEntry],
    delayedEffectsNotes: nextDelayedNotes,
    history: [...state.history, monthRecord],
  };

  // Immediate fail checks (any month)
  if (endingCash < 0 || nextReputation < 20 || nextState.parentsTrust <= 10) {
    nextState = {
      ...nextState,
      phase: 'ended',
      ending: evaluateLearnerEnding(nextState),
    };
  }

  return nextState;
}

/**
 * Settles a quiz-only routine month (Months 2, 10, 14, 20) where Kendrick's script
 * has Hale's Quiz and steady shop operations without a separate Decision Card popup.
 */
export function settleRoutineMonth(state: LearnerGameState): LearnerGameState {
  if (state.decisionMadeThisMonth || state.phase !== 'playing') return state;

  const macro = getMacroMonth(state.month);

  const updatedModifiers: ActiveModifier[] = state.modifiers
    .map((m) => ({ ...m, remainingMonths: m.remainingMonths - 1 }))
    .filter((m) => m.remainingMonths > 0);

  const stateForEcon: LearnerGameState = {
    ...state,
    modifiers: updatedModifiers,
  };

  const econ = estimateMonthlyEconomics(stateForEcon, macro);
  const scheduledPrincipal = state.debt > 0 ? Math.min(state.debt, 280) : 0;
  const endingDebtAfterAmort = state.debt - scheduledPrincipal;
  const endingDeposits = state.deposits + econ.cdYield;

  // Month 2 Delta Wave sentiment dip (-3% revenue ~-$600) per script
  const deltaDip = state.month === 2 ? -600 : 0;
  const netProfit = econ.operatingProfit + deltaDip;
  const endingCash = roundMoney(
    state.cash + netProfit - econ.cdYield - scheduledPrincipal,
  );

  let routineNote = `Routine operations closed for ${macro.dateLabel} — steady neighborhood foot traffic.`;
  if (state.month === 2) {
    routineNote =
      'Delta headlines nudged foot traffic down ~3%, just like a routine dip—regulars still lined up for their morning coffee.';
  } else if (state.month === 10) {
    routineNote =
      'Despite noisy Q1 GDP headlines, unemployment stayed near a 50-year low and your morning rush stayed steady.';
  } else if (state.month === 14) {
    routineNote =
      state.loanType === 'variable'
        ? 'Bank Notice: Your variable-rate loan payment just increased again as Prime hit 5.50%. Gas cooled, but core prices stayed 8.5% YoY.'
        : 'Monthly inflation read 0.0% from falling gas, while core shop costs stayed 8.5% above last year.';
  } else if (state.month === 20) {
    routineNote =
      'The Fed hiked another quarter point (Prime 7.74%). Routine operations held steady as inflation continued cooling.';
  }

  const monthRecord: LearnerMonthRecord = {
    month: state.month,
    dateLabel: macro.dateLabel,
    macro,
    revenue: econ.revenue + deltaDip,
    costs: econ.totalCosts,
    netProfit,
    endingCash,
    endingDeposits,
    endingDebt: endingDebtAfterAmort,
    endingReputation: state.reputation,
    endingTrust: state.parentsTrust,
  };

  let nextState: LearnerGameState = {
    ...state,
    cash: endingCash,
    deposits: endingDeposits,
    debt: endingDebtAfterAmort,
    modifiers: updatedModifiers,
    decisionMadeThisMonth: true,
    lastMonthOutcome: routineNote,
    history: [...state.history, monthRecord],
  };

  if (endingCash < 0 || nextState.reputation < 20 || nextState.parentsTrust <= 10) {
    nextState = {
      ...nextState,
      phase: 'ended',
      ending: evaluateLearnerEnding(nextState),
    };
  }

  return nextState;
}

export function advanceToNextMonth(state: LearnerGameState): LearnerGameState {
  if (state.phase !== 'playing') return state;

  if (state.month >= 24) {
    return {
      ...state,
      phase: 'ended',
      ending: evaluateLearnerEnding(state),
    };
  }

  return {
    ...state,
    month: state.month + 1,
    dialogueIndex: 0,
    tvOpenedThisMonth: false,
    halePaidThisMonth: false,
    jakePaidThisMonth: false,
    challengeCompletedThisMonth: false,
    challengeFeedback: undefined,
    decisionMadeThisMonth: false,
    phoneCompletedThisMonth: false,
    phoneFeedback: undefined,
    lastMonthOutcome: undefined,
  };
}

export interface ShopValuationBreakdown {
  netWorth: number;
  realTarget: number;
  beatInflation: boolean;
  last12MonthsProfit: number;
  earningPowerValue: number;
  futureCommitments: number;
  shopValue: number;
  benchmarkValue: number;
  decisionQualityPct: number;
  cdBenchmarkValue: number;
}

export function computeShopValuation(state: LearnerGameState): ShopValuationBreakdown {
  const netWorth = roundMoney(state.cash + state.deposits - state.debt);
  const beatInflation = netWorth >= INFLATION_TARGET_REAL_NET_WORTH;

  const recent12 = state.history.slice(-12);
  const last12MonthsProfit = roundMoney(
    recent12.reduce((sum, rec) => sum + rec.netProfit, 0),
  );
  const earningPowerValue = roundMoney(Math.max(0, last12MonthsProfit) * 2.5);
  const shopValue = roundMoney(
    earningPowerValue + state.cash + state.deposits - state.debt - state.futureCommitments,
  );

  const decisionQualityPct =
    state.decisionPointsPossible > 0
      ? Math.round((state.decisionPointsEarned / state.decisionPointsPossible) * 100)
      : 0;

  const cdBenchmarkValue = computeCdBenchmarkAtMonth(
    Math.max(1, state.history.length),
  );

  return {
    netWorth,
    realTarget: INFLATION_TARGET_REAL_NET_WORTH,
    beatInflation,
    last12MonthsProfit,
    earningPowerValue,
    futureCommitments: state.futureCommitments,
    shopValue,
    benchmarkValue: SHOP_BENCHMARK_VALUE,
    decisionQualityPct,
    cdBenchmarkValue,
  };
}

export function evaluateLearnerEnding(state: LearnerGameState): LearnerEnding {
  const val = computeShopValuation(state);

  if (state.cash < 0) {
    return {
      id: 'cash-crunch',
      title: 'Cash Crunch',
      rank: 'F',
      passed: false,
      quote: 'Profitable on paper. Empty in the bank. Rent was due on a Tuesday.',
      takeaway: 'Profit is an opinion; cash is a fact. Protect liquidity before chasing upgrades.',
      epilogue2024: EPILOGUES_BY_RANK.F,
    };
  }

  if (state.parentsTrust <= 10) {
    return {
      id: 'family-takeover',
      title: 'Family Takeover',
      rank: 'F',
      passed: false,
      quote: 'Mom and Dad stopped asking questions. They started making the decisions instead.',
      takeaway: 'If you can’t explain your numbers clearly, you don’t control them.',
      epilogue2024: EPILOGUES_BY_RANK.F,
    };
  }

  if (state.reputation < 20) {
    return {
      id: 'reputation-collapse',
      title: 'Reputation Collapse',
      rank: 'F',
      passed: false,
      quote: 'The numbers looked fine for a while. Then the regulars stopped coming, one by one.',
      takeaway: 'Some costs—trust, quality, and morale—don’t show up on the income statement until it’s too late.',
      epilogue2024: EPILOGUES_BY_RANK.F,
    };
  }

  if (!val.beatInflation) {
    if (state.debt >= 6000) {
      return {
        id: 'debt-zombie',
        title: 'Debt Zombie',
        rank: 'F',
        passed: false,
        quote: 'The lights are on and the line is long. But every dollar you earn goes to the bank first.',
        takeaway: 'Debt that is cheap today is not cheap forever when rates jump to 8.25%.',
        epilogue2024: EPILOGUES_BY_RANK.F,
      };
    }

    return {
      id: 'acquired-by-competitor',
      title: 'Acquired by Competitor',
      rank: 'F',
      passed: false,
      quote: 'The chain across the street made an offer. It was polite, and it was low. Mom and Dad said yes.',
      takeaway: 'Not losing nominal dollars is not the same as keeping real purchasing power.',
      epilogue2024: EPILOGUES_BY_RANK.F,
    };
  }

  let rank: EndingRank = 'C';
  if (val.shopValue >= SHOP_BENCHMARK_VALUE * 1.3 && val.decisionQualityPct >= 80) {
    rank = 'S';
  } else if (val.shopValue >= SHOP_BENCHMARK_VALUE * 1.15) {
    rank = 'A';
  } else if (val.shopValue >= SHOP_BENCHMARK_VALUE) {
    rank = 'B';
  }

  if (rank === 'S' || rank === 'A') {
    return {
      id: 'resilient-titan',
      title: 'Resilient Titan',
      rank,
      passed: true,
      quote:
        'Two years of frost, war, inflation, and a bank run. The shop is worth more today than the day you got it, in real dollars.',
      takeaway: 'Protect the downside first; the upside takes care of itself.',
      epilogue2024: EPILOGUES_BY_RANK[rank],
    };
  }

  return {
    id: 'steady-survivor',
    title: 'Steady Survivor',
    rank,
    passed: true,
    quote:
      'You made it. Not every call was right, but you never bet the entire shop on a single guess.',
    takeaway: 'Survival through a full macro cycle is a strategy in itself.',
    epilogue2024: EPILOGUES_BY_RANK[rank],
  };
}

export function startLearnerNextLoop(state: LearnerGameState): LearnerGameState {
  const val = computeShopValuation(state);
  const ending = state.ending ?? evaluateLearnerEnding(state);

  const trapLessons = state.decisionLog
    .filter((d) => d.quality === 'trap')
    .slice(0, 3)
    .map((d) => `${d.label}: ${d.title} — ${d.note}`);

  const fallbackLessons =
    trapLessons.length > 0
      ? trapLessons
      : [
          ending.takeaway,
          `Final Shop Valuation: $${val.shopValue.toLocaleString()} (Target benchmark: $${SHOP_BENCHMARK_VALUE.toLocaleString()})`,
        ];

  const newMemory: LoopMemory = {
    runNumber: state.runNumber,
    endingTitle: ending.title,
    rank: ending.rank,
    finalNetWorth: val.netWorth,
    decisionQualityPct: val.decisionQualityPct,
    topLessons: fallbackLessons,
  };

  const previousRunCashSeries = state.history.map((h) => ({
    month: h.month,
    cash: h.endingCash,
  }));

  return createLearnerState(state.mode, state.runNumber + 1, {
    memories: [...state.memories, newMemory],
    previousRunCashSeries,
  });
}
