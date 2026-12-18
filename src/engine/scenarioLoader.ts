import rawScenarioData from '../data/scenarios.json' with { type: 'json' };
import type { MacroMonth, MacroScenario } from '../types/game.ts';

function formatSignedPct(value: number, decimals = 2): string {
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(decimals)}%`;
}

/**
 * Generates a factual macro ticker fallback when narrative headlines are still blank in JSON.
 * Once content headlines are populated in src/data/scenarios.json, those take precedence.
 */
export function buildFallbackHeadline(month: MacroMonth): string {
  return (
    `${month.dateLabel}: CPI ${formatSignedPct(month.inflationMoM)} MoM ` +
    `(${month.inflationYoY.toFixed(1)}% YoY), Prime ${month.primeRate.toFixed(2)}%, ` +
    `Arabica ${formatSignedPct(month.arabicaChangeMoM, 1)} MoM, ` +
    `Sentiment ${month.consumerSentiment.toFixed(1)}, Unemp ${month.unemploymentRate.toFixed(1)}%.`
  );
}

/**
 * Loads the official 24-month FRED scenario from src/data/scenarios.json
 * without modifying any numeric FRED values, supplying factual fallback headlines if empty.
 */
export function loadDefaultScenario(): MacroScenario {
  const scenario = rawScenarioData as MacroScenario;
  return {
    ...scenario,
    months: scenario.months.map((m) => ({
      ...m,
      headline: m.headline.trim() ? m.headline : buildFallbackHeadline(m),
    })),
  };
}
