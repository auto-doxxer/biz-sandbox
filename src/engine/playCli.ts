/// <reference types="node" />
import { stdin as input, stdout as output } from 'node:process';
import { createInterface } from 'node:readline/promises';
import eventsData from '../data/events.json' with { type: 'json' };
import type {
  DilemmaEvent,
  EventChoice,
  EventEffect,
  GameMode,
  GameState,
  MacroMonth,
  PlayerDecision,
} from '../types/game.ts';
import { evaluateEnding, generatePostMortem } from './endings.ts';
import { loadDefaultScenario } from './scenarioLoader.ts';
import {
  HALE_ESPRESSO_CONFIG,
  SIMULATION_CONFIG,
  computeMacroDemandIndex,
  createInitialState,
  stepMonth,
} from './simulation.ts';

class CliPrompter {
  private readonly rl: ReturnType<typeof createInterface>;
  private readonly lineIterator: AsyncIterator<string>;

  constructor() {
    this.rl = createInterface({ input, output });
    this.lineIterator = this.rl[Symbol.asyncIterator]();
  }

  async ask(questionText: string): Promise<string> {
    this.rl.setPrompt(questionText);
    this.rl.prompt();
    const next = await this.lineIterator.next();
    if (next.done) {
      throw new Error('Input stream closed (EOF).');
    }
    return next.value;
  }

  close(): void {
    this.rl.close();
  }
}
const EVENTS = eventsData as DilemmaEvent[];
const CHOICE_LETTERS = ['A', 'B', 'C', 'D'] as const;

function fmtUsd(value: number): string {
  const sign = value < 0 ? '-' : '';
  return `${sign}$${Math.abs(value).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function fmtUsdInt(value: number): string {
  const sign = value < 0 ? '-' : '';
  return `${sign}$${Math.abs(Math.round(value)).toLocaleString('en-US')}`;
}

function fmtSignedPct(value: number, decimals = 2): string {
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(decimals)}%`;
}

function printDivider(char = '=', width = 88): void {
  console.log(char.repeat(width));
}

function printMonthBriefing(state: GameState, macro: MacroMonth): void {
  const demandIndex = computeMacroDemandIndex(macro);
  const cupsPerStaff =
    SIMULATION_CONFIG.baseCupsPerStaff +
    (state.hasHaleEspresso ? HALE_ESPRESSO_CONFIG.capacityPerStaffBonus : 0);
  const serviceCapacity = state.staffCount * cupsPerStaff;
  const dueEffects = state.delayedEffects.filter((d) => d.triggerMonth <= macro.month);

  printDivider('=');
  console.log(
    `BULAN ${macro.month}/24 | ${macro.dateLabel} (${macro.date}) | Mode: ${state.mode.toUpperCase()} | Run #${state.runNumber}`,
  );
  printDivider('-');
  console.log(`BERITA MAKRO : ${macro.headline}`);
  console.log(
    `INDIKATOR FRED: CPI YoY ${macro.inflationYoY.toFixed(1)}% (${fmtSignedPct(macro.inflationMoM)} MoM) | ` +
      `Prime Rate ${macro.primeRate.toFixed(2)}% | 12m CD ${macro.cdRate12mNational.toFixed(2)}%`,
  );
  console.log(
    `               Arabica ${macro.arabicaCentsPerLb.toFixed(1)}c/lb (${fmtSignedPct(macro.arabicaChangeMoM, 1)} MoM) | ` +
      `Dairy ${fmtSignedPct(macro.dairyCpiMoM)} MoM | FoodAway ${fmtSignedPct(macro.foodAwayFromHomeCpiMoM)} MoM`,
  );
  console.log(
    `               Sentiment ${macro.consumerSentiment.toFixed(1)} | GDP ${fmtSignedPct(macro.realGdpGrowthQoQAnnualized, 1)} | ` +
      `Unemp ${macro.unemploymentRate.toFixed(1)}% | DemandIdx ${demandIndex.toFixed(3)}x`,
  );
  printDivider('-');
  console.log('KONDISI KEDAI KOPI SAAT INI:');
  console.log(
    `  Cash         : ${fmtUsdInt(state.cash)}`.padEnd(46) +
      `Inventory    : ${state.inventory.toLocaleString('en-US')} cups`,
  );
  console.log(
    `  In-Transit   : ${state.inTransitInventory.toLocaleString('en-US')} cups (tiba bulan ini)`.padEnd(46) +
      `Debt         : ${fmtUsdInt(state.debt)} / Limit ${fmtUsdInt(state.creditLimit)}`,
  );
  console.log(
    `  Reputation   : ${state.reputation.toFixed(1)} / 100`.padEnd(46) +
      `Staff        : ${state.staffCount} barista (kapasitas ${serviceCapacity.toLocaleString('en-US')} cups)`,
  );
  console.log(
    `  Est. COGS    : ${fmtUsd(state.unitCost)}/cup`.padEnd(46) +
      `Fixed Cost   : ~${fmtUsdInt(state.fixedCost)}/bln`,
  );
  console.log(
    `  Ref. Harga   : ${fmtUsd(state.marketReferencePrice)}/cup`.padEnd(46) +
      `12m CD Bench : ${fmtUsdInt(state.cdBenchmarkValue)}`,
  );

  if (dueEffects.length > 0) {
    printDivider('-');
    console.log('EFEK TERTUNDA AKTIF BULAN INI:');
    for (const eff of dueEffects) {
      console.log(`  - ${eff.label}`);
    }
  }

  if (macro.advisors && macro.advisors.length > 0) {
    printDivider('-');
    console.log('DIALOG PENASIHAT:');
    for (const line of macro.advisors) {
      console.log(`  > "${line}"`);
    }
  }

  if (macro.explanation && macro.explanation.trim().length > 0) {
    console.log(`CATATAN EKONOMI: ${macro.explanation}`);
  }
}

async function promptDilemmaChoice(
  prompter: CliPrompter,
  event: DilemmaEvent,
): Promise<{ choice: EventChoice; effect: EventEffect }> {
  printDivider('-');
  console.log(`[KARTU DILEMA] ${event.title}`);
  console.log(event.description);
  console.log('');

  event.choices.forEach((choice, idx) => {
    const letter = CHOICE_LETTERS[idx] ?? String(idx + 1);
    console.log(`  [${letter}] ${choice.label}`);
    console.log(`      -> ${choice.summary}`);
  });

  const validMap = new Map<string, EventChoice>();
  event.choices.forEach((choice, idx) => {
    const letter = CHOICE_LETTERS[idx] ?? String(idx + 1);
    validMap.set(letter, choice);
  });

  const allowedLabels = Array.from(validMap.keys()).join('/');

  while (true) {
    const raw = await prompter.ask(`\nPilih opsi (${allowedLabels}) [default A]: `);
    const key = (raw.trim() || 'A').toUpperCase();
    const matched = validMap.get(key);
    if (matched) {
      console.log(`  Dipilih [${key}]: ${matched.label}`);
      return { choice: matched, effect: matched.effects };
    }
    console.log(`  Input tidak valid. Masukkan salah satu huruf: ${allowedLabels}.`);
  }
}

async function promptNumber(
  prompter: CliPrompter,
  label: string,
  defaultValue: number,
  options: { min?: number; max?: number; integer?: boolean } = {},
): Promise<number> {
  const defaultDisplay = options.integer
    ? Math.round(defaultValue).toString()
    : defaultValue.toFixed(2);

  while (true) {
    const raw = await prompter.ask(`  ${label} [Enter = ${defaultDisplay}]: `);
    const trimmed = raw.trim();

    if (trimmed === '') {
      return defaultValue;
    }

    const parsed = Number(trimmed.replace(/,/g, ''));
    if (!Number.isFinite(parsed)) {
      console.log('    Masukkan angka yang valid.');
      continue;
    }

    const value = options.integer ? Math.round(parsed) : parsed;
    if (options.min !== undefined && value < options.min) {
      console.log(`    Nilai minimal adalah ${options.min}.`);
      continue;
    }
    if (options.max !== undefined && value > options.max) {
      console.log(`    Nilai maksimal adalah ${options.max}.`);
      continue;
    }

    return value;
  }
}

function printMonthSummary(nextState: GameState): void {
  const rec = nextState.history[nextState.history.length - 1];
  if (!rec) return;

  printDivider('-');
  console.log(`RINGKASAN HASIL BULAN ${rec.month} (${rec.label}):`);
  console.log(
    `  Permintaan   : ${rec.demand.toLocaleString('en-US')} cups | ` +
      `Terjual: ${rec.unitsSold.toLocaleString('en-US')} cups | ` +
      `Stockout/Unmet: ${rec.unmetDemand.toLocaleString('en-US')} cups`,
  );
  console.log(
    `  Pendapatan   : ${fmtUsdInt(rec.revenue)} | COGS: ${fmtUsdInt(rec.cogs)} (${fmtUsd(rec.unitCost)}/cup) | ` +
      `OpEx: ${fmtUsdInt(rec.operatingExpenses)} | Bunga: ${fmtUsdInt(rec.interestExpense)}`,
  );
  console.log(
    `  Net Profit   : ${fmtUsdInt(rec.netProfit)} | ` +
      `Cash Akhir: ${fmtUsdInt(rec.endingCash)} | ` +
      `Stok Akhir: ${rec.endingInventory.toLocaleString('en-US')} (In-Transit: ${rec.inTransitInventory.toLocaleString('en-US')})`,
  );
  console.log(
    `  Utang Akhir  : ${fmtUsdInt(rec.endingDebt)} / Limit ${fmtUsdInt(rec.creditLimit)} | ` +
      `Reputasi: ${rec.endingReputation.toFixed(1)}/100 | Staff: ${rec.staffCount}`,
  );

  if (rec.appliedDelayedEffectIds.length > 0) {
    console.log(
      `  Delayed Fired: ${rec.appliedDelayedEffectIds.join(', ')}`,
    );
  }
}

function printEndingAndPostMortem(state: GameState): void {
  const ending = evaluateEnding(state);
  const report = generatePostMortem(state);

  console.log('');
  printDivider('=');
  console.log('SIMULASI SELESAI — LAPORAN AKHIR & POST-MORTEM');
  printDivider('=');
  console.log(`ENDING      : ${ending.title} [Rank ${ending.rank}]`);
  console.log(`ARCHETYPE   : ${ending.archetype}`);
  console.log(`RINGKASAN   : ${ending.summary}`);
  console.log(`PELAJARAN   : ${ending.keyLesson}`);
  printDivider('-');
  console.log('POST-MORTEM KINERJA 24 BULAN:');
  console.log(
    `  Bulan Bertahan : ${report.monthsSurvived}/24 | Total Cup Terjual: ${report.totalCupsSold.toLocaleString('en-US')} | Rata-rata Harga: ${fmtUsd(report.averagePrice)}`,
  );
  console.log(
    `  Total Revenue  : ${fmtUsdInt(report.totalRevenue)} | Total Net Profit: ${fmtUsdInt(report.metrics.totalProfit)} | Total Bunga: ${fmtUsdInt(report.metrics.totalInterestPaid)}`,
  );
  console.log(
    `  Cash Akhir     : ${fmtUsdInt(report.metrics.cash)} | Utang Akhir: ${fmtUsdInt(report.metrics.debt)} | Reputasi Akhir: ${report.metrics.reputation.toFixed(1)}/100`,
  );
  console.log(
    `  Peak Cash      : ${fmtUsdInt(report.peakCash.value)} (M${report.peakCash.month} ${report.peakCash.label}) | ` +
      `Lowest Cash: ${fmtUsdInt(report.lowestCash.value)} (M${report.lowestCash.month} ${report.lowestCash.label})`,
  );
  console.log(
    `  Stockouts      : ${report.metrics.totalStockouts} bulan (${report.metrics.totalUnmetUnits.toLocaleString('en-US')} cups hilang)`,
  );
  console.log(
    `  12m CD Bench   : Net Cash ${fmtUsdInt(report.metrics.netCashPosition)} vs CD ${fmtUsdInt(report.metrics.cdBenchmarkValue)} ` +
      `(${report.metrics.excessOverCd >= 0 ? '+' : ''}${fmtUsdInt(report.metrics.excessOverCd)} | ${report.metrics.beatCdBenchmark ? 'BEAT CD' : 'TRAILED CD'})`,
  );
  printDivider('-');
  console.log('ANALISIS AKAR MASALAH (ROOT CAUSES):');
  for (const cause of report.rootCauses) {
    console.log(`  - ${cause}`);
  }
  console.log('REKOMENDASI UNTUK TIME LOOP BERIKUTNYA:');
  for (const rec of report.recommendations) {
    console.log(`  * ${rec}`);
  }
  printDivider('=');
}

async function main(): Promise<void> {
  const prompter = new CliPrompter();
  const scenario = loadDefaultScenario();

  try {
    printDivider('=');
    console.log('BUSINESS SURVIVAL SANDBOX — TERMINAL EDITION (COFFEE SHOP SIM)');
    console.log(`Skenario: ${scenario.label}`);
    printDivider('=');

    const modeRaw = await prompter.ask(
      'Pilih mode [1 = Learner (default), 2 = Expert]: ',
    );
    const mode: GameMode = modeRaw.trim() === '2' ? 'expert' : 'learner';

    let state = createInitialState(mode, 1);
    let lastDecision: PlayerDecision = {
      price: SIMULATION_CONFIG.initialReferencePrice,
      orderQty: SIMULATION_CONFIG.initialBaseDemand,
      marketingBudget: 500,
      loanDelta: 0,
    };

    for (const macro of scenario.months) {
      if (state.isGameOver) {
        break;
      }

      printMonthBriefing(state, macro);

      const event = EVENTS.find((e) => e.triggerMonth === macro.month);
      let choiceEffect: EventEffect | undefined;
      let stepMeta: { triggeredEventId?: string; selectedChoiceId?: string } | undefined;

      if (event) {
        const picked = await promptDilemmaChoice(prompter, event);
        choiceEffect = picked.effect;
        stepMeta = {
          triggeredEventId: event.id,
          selectedChoiceId: picked.choice.id,
        };
      }

      printDivider('-');
      console.log('KEPUTUSAN BULAN INI (tekan Enter untuk pakai nilai default):');

      const price = await promptNumber(prompter, '1. Harga Jual per Cup ($)', lastDecision.price, {
        min: 0.5,
      });
      const orderQty = await promptNumber(
        prompter,
        '2. Order Stok Bulan Ini (cups, tiba bulan depan)',
        lastDecision.orderQty,
        { min: 0, integer: true },
      );
      const marketingBudget = await promptNumber(
        prompter,
        '3. Bujet Marketing ($)',
        lastDecision.marketingBudget,
        { min: 0 },
      );
      const loanDelta = await promptNumber(
        prompter,
        '4. Pinjaman (+) / Bayar Utang (-) ($)',
        0,
        { min: -state.debt },
      );

      const decision: PlayerDecision = {
        price,
        orderQty,
        marketingBudget,
        loanDelta,
      };
      lastDecision = { ...decision, loanDelta: 0 };

      state = stepMonth(state, decision, macro, choiceEffect, stepMeta);
      printMonthSummary(state);

      if (state.isGameOver && macro.month < scenario.months.length) {
        console.log('\n[!] GAME OVER DINI — Bisnis gagal bertahan sebelum bulan 24.');
        break;
      }
    }

    printEndingAndPostMortem(state);
  } finally {
    prompter.close();
  }
}

main().catch((err) => {
  console.error('CLI error:', err);
  process.exitCode = 1;
});
