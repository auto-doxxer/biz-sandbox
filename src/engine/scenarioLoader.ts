import rawScenarioData from '../data/scenarios.json' with { type: 'json' };
import type {
  FredRawMonth,
  FredScenarioFile,
  MacroMonth,
  MacroScenario,
} from '../types/game.ts';

/**
 * Transparent demand index calibration derived from University of Michigan
 * Consumer Sentiment (UMCSENT) in the FRED dataset.
 *
 * Baseline = 80.0 (start of cycle Jul 2021 is 81.2).
 * Sensitivity = 0.45 so the real historical trough (UMCSENT = 50.0 in Jun 2022)
 * translates into a realistic ~17% contraction in coffee-shop/retail foot traffic (0.831).
 */
export const DEMAND_INDEX_CALIBRATION = {
  sentimentBaseline: 80,
  sentimentSensitivity: 0.45,
  minDemandIndex: 0.65,
  maxDemandIndex: 1.25,
} as const;

export function computeDemandIndexFromSentiment(consumerSentiment: number): number {
  const {
    sentimentBaseline,
    sentimentSensitivity,
    minDemandIndex,
    maxDemandIndex,
  } = DEMAND_INDEX_CALIBRATION;

  const rawIndex =
    1 + ((consumerSentiment - sentimentBaseline) / sentimentBaseline) * sentimentSensitivity;
  const clamped = Math.min(maxDemandIndex, Math.max(minDemandIndex, rawIndex));
  return Math.round(clamped * 1000) / 1000;
}

function formatSignedPct(value: number, decimals = 2): string {
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(decimals)}%`;
}

/**
 * Generates a factual macro ticker fallback when narrative headlines are still blank in JSON.
 * Once content headlines are populated in src/data/scenarios.json, those take precedence.
 */
function buildFallbackHeadline(raw: FredRawMonth): string {
  return (
    `${raw.dateLabel}: CPI ${formatSignedPct(raw.inflationMoM)} MoM ` +
    `(${raw.inflationYoY.toFixed(1)}% YoY), Prime Rate ${raw.primeRate.toFixed(2)}%, ` +
    `Arabica ${formatSignedPct(raw.arabicaChangeMoM, 1)} MoM, ` +
    `Sentiment ${raw.consumerSentiment.toFixed(1)}.`
  );
}

/**
 * Converts a single raw FRED month record into the engine's normalized MacroMonth contract.
 */
export function adaptFredMonth(raw: FredRawMonth): MacroMonth {
  const narrativeHeadline = raw.headline?.trim();

  return {
    month: raw.month,
    label: raw.dateLabel,
    inflationRate: raw.inflationMoM,
    interestRate: raw.primeRate,
    demandIndex: computeDemandIndexFromSentiment(raw.consumerSentiment),
    headline: narrativeHeadline ? narrativeHeadline : buildFallbackHeadline(raw),
    date: raw.date,
    cpiIndex: raw.cpiIndex,
    inflationYoY: raw.inflationYoY,
    arabicaCentsPerLb: raw.arabicaCentsPerLb,
    arabicaChangeMoM: raw.arabicaChangeMoM,
    foodAwayFromHomeCpiMoM: raw.foodAwayFromHomeCpiMoM,
    dairyCpiMoM: raw.dairyCpiMoM,
    unemploymentRate: raw.unemploymentRate,
    consumerSentiment: raw.consumerSentiment,
    realGdpGrowthQoQAnnualized: raw.realGdpGrowthQoQAnnualized,
    cdRate12mNational: raw.cdRate12mNational,
    advisors: raw.advisors,
    explanation: raw.explanation,
  };
}

/**
 * Adapts a full FRED scenario JSON object into a normalized MacroScenario.
 */
export function adaptFredScenario(rawFile: FredScenarioFile): MacroScenario {
  return {
    scenarioId: rawFile.scenarioId,
    label: rawFile.label,
    note: rawFile.note,
    sources: rawFile.sources,
    computedFields: rawFile.computedFields,
    months: rawFile.months.map(adaptFredMonth),
  };
}

/**
 * Loads the default 24-month FRED scenario bundled in src/data/scenarios.json.
 */
export function loadDefaultScenario(): MacroScenario {
  return adaptFredScenario(rawScenarioData as FredScenarioFile);
}
