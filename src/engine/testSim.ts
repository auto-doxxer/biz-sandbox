import eventsData from '../data/events.json' with { type: 'json' };
import type {
  DilemmaEvent,
  EventEffect,
  GameState,
  MacroMonth,
  MonthlyRecord,
  PlayerDecision,
} from '../types/game.ts';
import { computeEndingMetrics, evaluateEnding } from './endings.ts';
import { loadDefaultScenario } from './scenarioLoader.ts';
import {
  HALE_ESPRESSO_CONFIG,
  buyHaleEspresso,
  computeMacroDemandIndex,
  createInitialState,
  startNextLoop,
  stepMonth,
} from './simulation.ts';

const SCENARIO = loadDefaultScenario();
const MONTHS = SCENARIO.months;
const EVENTS = eventsData as DilemmaEvent[];
const CHECKPOINT_MONTHS = new Set([1, 6, 12, 18, 24]);

interface StrategyDefinition {
  code: string;
  name: string;
  description: string;
  beforeStep?: (state: GameState, macro: MacroMonth) => GameState;
  decide: (state: GameState, macro: MacroMonth) => PlayerDecision;
  chooseEvent?: (event: DilemmaEvent, state: GameState) => { choiceId: string; effect: EventEffect } | undefined;
}

/**
 * (A) Disciplined Coffee Operator (+ Hale Espresso CapEx):
 * Tracks Food Away from Home CPI & Arabica/Dairy cost shifts, invests in Hale Espresso
 * once cash buffer is healthy, forecasts 1-month lead time, and stays debt-free.
 */
function disciplinedOperatorStrategy(state: GameState, macro: MacroMonth): PlayerDecision {
  const projectedRefPrice =
    state.marketReferencePrice * (1 + macro.foodAwayFromHomeCpiMoM / 100);
  const price = Math.round(projectedRefPrice * 1.03 * 100) / 100;
  const marketingBudget = macro.consumerSentiment < 60 ? 500 : 750;

  const demandIndex = computeMacroDemandIndex(macro);
  const repFactor = 0.15 + 0.85 * Math.pow(state.reputation / 75, 1.15);
  const mktFactor = 1 + 0.35 * (marketingBudget / (marketingBudget + 1_200));
  const estDemand = Math.round(state.baseDemand * demandIndex * mktFactor * repFactor);

  const availableThisMonth = state.inventory + state.inTransitInventory;
  const projectedEndInv = Math.max(0, availableThisMonth - estDemand);
  const safetyBuffer = 450;
  const orderQty = Math.max(0, estDemand + safetyBuffer - projectedEndInv);

  return {
    price,
    orderQty,
    marketingBudget,
    loanDelta: state.debt > 0 && state.cash > 25_000 ? -Math.min(state.debt, 3_000) : 0,
  };
}

/**
 * (B) Complacent / Status-Quo Operator:
 * Keeps coffee price frozen at $5.25 despite 9% CPI and soaring Arabica/Dairy costs,
 * never upgrades equipment, and defers barista wage raises (triggering delayed attrition).
 */
function complacentStatusQuoStrategy(state: GameState, macro: MacroMonth): PlayerDecision {
  const price = 5.25;
  const marketingBudget = 300;
  const demandIndex = computeMacroDemandIndex(macro);
  const estDemand = Math.round(state.baseDemand * demandIndex * 1.05);
  const availableThisMonth = state.inventory + state.inTransitInventory;
  const projectedEndInv = Math.max(0, availableThisMonth - estDemand);
  const orderQty = Math.max(0, estDemand + 300 - projectedEndInv);

  return {
    price,
    orderQty,
    marketingBudget,
    loanDelta: 0,
  };
}

/**
 * (C) Panic Stock-Cutter:
 * Panics when Arabica spikes and Consumer Sentiment drops—slashes replenishment orders,
 * cuts marketing to $0, and hikes cup prices aggressively -> cascading stockouts & reputation collapse.
 */
function panicStockCutterStrategy(state: GameState, macro: MacroMonth): PlayerDecision {
  const price = Math.round(state.marketReferencePrice * 1.38 * 100) / 100;
  const marketingBudget = 0;

  let orderQty = 1_400;
  if (macro.arabicaChangeMoM > 3 || macro.inflationMoM >= 0.6) {
    orderQty = 600;
  }
  if (state.month >= 6 && state.cash < 30_000) {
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
 * (D) Over-Leveraged Borrower (Debt Zombie):
 * Underprices coffee at $4.85 while overspending on local ads, surviving 24 months only
 * by leaning on its credit line as Prime Rate climbs to 8.25% and creditLimit tightens.
 */
function overLeveragedStrategy(state: GameState, macro: MacroMonth): PlayerDecision {
  const price = 5.05;
  const marketingBudget = 1_450;
  const demandIndex = computeMacroDemandIndex(macro);
  const estDemand = Math.round(state.baseDemand * demandIndex * 1.15);
  const availableThisMonth = state.inventory + state.inTransitInventory;
  const projectedEndInv = Math.max(0, availableThisMonth - estDemand);
  const orderQty = Math.max(1_000, estDemand + 250 - projectedEndInv);

  // Borrows whenever cash dips below $20k (clamped by dynamic FRED creditLimit).
  const loanDelta = state.cash < 20_000 ? 6_000 : 0;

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
    name: 'Disciplined Operator (+ Hale Espresso)',
    description:
      'Inflation-aware pricing, lead-time replenishment, invests in Hale Espresso when cash >= $30k, zero debt.',
    beforeStep: (state) => {
      if (!state.hasHaleEspresso && state.cash >= 30_000 && state.month <= 12) {
        return buyHaleEspresso(state);
      }
      return state;
    },
    decide: disciplinedOperatorStrategy,
    chooseEvent: (event) => {
      // Picks quality-preserving / long-term choices.
      const choice = event.choices[0];
      return choice ? { choiceId: choice.id, effect: choice.effects } : undefined;
    },
  },
  {
    code: 'B',
    name: 'Complacent Status-Quo Operator',
    description:
      'Freezes price at $5.25 despite inflation, no CapEx upgrade, defers raises (triggers delayed barista quit).',
    decide: complacentStatusQuoStrategy,
    chooseEvent: (event) => {
      // Picks cash-preserving short-term option (including delayed barista resignation at M10 -> M12).
      const choice = event.choices[event.choices.length - 1];
      return choice ? { choiceId: choice.id, effect: choice.effects } : undefined;
    },
  },
  {
    code: 'C',
    name: 'Panic Stock-Cutter',
    description:
      'Slashes bean/milk orders on inflation spikes, zeros marketing, and gouges cup prices.',
    decide: panicStockCutterStrategy,
  },
  {
    code: 'D',
    name: 'Over-Leveraged Borrower (Debt Zombie)',
    description:
      'Underprices coffee ($5.05), overspends on ads ($1,450/mo), and leans on credit into an 8.25% Prime Rate cycle.',
    decide: overLeveragedStrategy,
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
    pad(fmtUsd(rec.endingCash), 10),
    pad(`${rec.endingInventory}/${rec.inTransitInventory}`, 11),
    pad(`${fmtUsd(rec.endingDebt)}/${fmtUsd(rec.creditLimit)}`, 16),
    pad(`${rec.endingReputation.toFixed(1)}`, 5),
    pad(`${rec.staffCount}`, 3),
    pad(`${rec.unitsSold}/${rec.demand}`, 11),
    pad(`$${rec.unitCost.toFixed(2)}`, 6),
    pad(fmtUsd(rec.netProfit), 9),
  ].join(' | ');

  console.log(note ? `${row}  <-- ${note}` : row);
}

function runStrategySimulation(strategy: StrategyDefinition): GameState {
  let state = createInitialState('learner', 1);
  let boughtHaleAtMonth: number | null = null;
  const firedDelayedLogs: string[] = [];

  for (const macro of MONTHS) {
    if (state.isGameOver) {
      break;
    }

    if (strategy.beforeStep) {
      const hadHale = state.hasHaleEspresso;
      state = strategy.beforeStep(state, macro);
      if (!hadHale && state.hasHaleEspresso) {
        boughtHaleAtMonth = macro.month;
      }
    }

    const event = EVENTS.find((e) => e.triggerMonth === macro.month);
    const eventResolution =
      event && strategy.chooseEvent ? strategy.chooseEvent(event, state) : undefined;

    const decision = strategy.decide(state, macro);
    state = stepMonth(
      state,
      decision,
      macro,
      eventResolution?.effect,
      eventResolution && event
        ? {
            triggeredEventId: event.id,
            selectedChoiceId: eventResolution.choiceId,
          }
        : undefined,
    );

    const last = state.history[state.history.length - 1];
    if (last && last.appliedDelayedEffectIds.length > 0) {
      firedDelayedLogs.push(
        `M${last.month} (${last.label}): ${last.appliedDelayedEffectIds.join(', ')}`,
      );
    }
  }

  const ending = evaluateEnding(state);
  const metrics = computeEndingMetrics(state);
  const lastRecord = state.history[state.history.length - 1];

  console.log('='.repeat(118));
  console.log(`[Strategy ${strategy.code}] ${strategy.name}`);
  console.log(`Profile : ${strategy.description}`);
  if (boughtHaleAtMonth !== null) {
    console.log(
      `CapEx   : Purchased Hale Espresso at Month ${boughtHaleAtMonth} (-${fmtUsd(HALE_ESPRESSO_CONFIG.cost)}, -10% COGS, +6 Rep, +300 cups/staff)`,
    );
  }
  if (firedDelayedLogs.length > 0) {
    console.log(`Delayed : ${firedDelayedLogs.join(' | ')}`);
  }
  console.log('-'.repeat(118));
  console.log(
    [
      pad('Month', 14, 'left'),
      pad('Cash', 10),
      pad('Inv/Trns', 11),
      pad('Debt/Limit', 16),
      pad('Rep', 5),
      pad('Stf', 3),
      pad('Sold/Dem', 11),
      pad('COGS', 6),
      pad('Profit', 9),
    ].join(' | '),
  );
  console.log('-'.repeat(118));

  for (const rec of state.history) {
    const isCheckpoint = CHECKPOINT_MONTHS.has(rec.month);
    const isEarlyGameOver = rec === lastRecord && rec.month < 24;

    if (isCheckpoint || isEarlyGameOver) {
      const note = isEarlyGameOver ? 'GAME OVER EARLY' : '';
      printCheckpointRow(rec, note);
    }
  }

  console.log('-'.repeat(118));
  console.log(
    `Survived        : ${state.history.length}/24 mo | Total Profit: ${fmtUsd(metrics.totalProfit)} | ` +
      `Stockouts: ${metrics.totalStockouts} mo (${metrics.totalUnmetUnits} cups) | ` +
      `Interest Paid: ${fmtUsd(metrics.totalInterestPaid)}`,
  );
  console.log(
    `CD Benchmark    : Net Cash ${fmtUsd(metrics.netCashPosition)} vs 12m CD ${fmtUsd(metrics.cdBenchmarkValue)} ` +
      `(${metrics.excessOverCd >= 0 ? '+' : ''}${fmtUsd(metrics.excessOverCd)} | ${metrics.beatCdBenchmark ? 'BEAT CD' : 'TRAILED CD'})`,
  );
  console.log(
    `ENDING          : ${ending.title} [Rank ${ending.rank}] (${ending.archetype})`,
  );
  console.log(`Key Lesson      : ${ending.keyLesson}\n`);

  return state;
}

console.log('\n=== BUSINESS SURVIVAL SANDBOX v0.2: COFFEE SHOP FRED SIMULATION ===');
console.log(`Scenario : ${SCENARIO.label} [${SCENARIO.scenarioId}]`);
console.log(
  `Sources  : ${Object.keys(SCENARIO.sources).length} official FRED series (${MONTHS[0]?.dateLabel} -> ${MONTHS[MONTHS.length - 1]?.dateLabel})\n`,
);

let sampleFinishedState: GameState | null = null;
for (const strategy of STRATEGIES) {
  const finalState = runStrategySimulation(strategy);
  if (strategy.code === 'A') {
    sampleFinishedState = finalState;
  }
}

if (sampleFinishedState) {
  const nextLoop = startNextLoop(sampleFinishedState);
  console.log('='.repeat(118));
  console.log(
    `[Time Loop Check] startNextLoop(): runNumber ${sampleFinishedState.runNumber} -> ${nextLoop.runNumber} | ` +
      `mode=${nextLoop.mode} | month=${nextLoop.month} | cash=${fmtUsd(nextLoop.cash)} | ` +
      `debt=${fmtUsd(nextLoop.debt)} | staff=${nextLoop.staffCount} | delayedQueue=${nextLoop.delayedEffects.length}`,
  );
  console.log('='.repeat(118));
}
