import endingsData from '../data/endings.json' with { type: 'json' };
import type { EndingResult, GameState } from '../types/game.ts';

const ENDINGS = endingsData as EndingResult[];

export interface EndingMetrics {
  cash: number;
  debt: number;
  reputation: number;
  staffCount: number;
  totalProfit: number;
  totalStockouts: number;
  totalUnmetUnits: number;
  totalInterestPaid: number;
  netCashPosition: number;
  cdBenchmarkValue: number;
  excessOverCd: number;
  beatCdBenchmark: boolean;
}

function getEndingById(id: string): EndingResult {
  const found = ENDINGS.find((ending) => ending.id === id);
  if (!found) {
    throw new Error(
      `Missing ending definition for id "${id}" in src/data/endings.json`,
    );
  }
  return found;
}

/**
 * Aggregates final performance metrics from the completed coffee-shop simulation state,
 * including the passive 12-Month National CD benchmark comparison.
 */
export function computeEndingMetrics(state: GameState): EndingMetrics {
  const totalProfit =
    Math.round(
      state.history.reduce((sum, record) => sum + record.netProfit, 0) * 100,
    ) / 100;

  const totalStockouts = state.history.filter(
    (record) => record.unmetDemand > 0,
  ).length;

  const totalUnmetUnits = state.history.reduce(
    (sum, record) => sum + record.unmetDemand,
    0,
  );

  const totalInterestPaid =
    Math.round(
      state.history.reduce((sum, record) => sum + record.interestExpense, 0) * 100,
    ) / 100;

  const netCashPosition = Math.round((state.cash - state.debt) * 100) / 100;
  const excessOverCd =
    Math.round((netCashPosition - state.cdBenchmarkValue) * 100) / 100;

  return {
    cash: state.cash,
    debt: state.debt,
    reputation: state.reputation,
    staffCount: state.staffCount,
    totalProfit,
    totalStockouts,
    totalUnmetUnits,
    totalInterestPaid,
    netCashPosition,
    cdBenchmarkValue: state.cdBenchmarkValue,
    excessOverCd,
    beatCdBenchmark: netCashPosition > state.cdBenchmarkValue,
  };
}

/**
 * Maps final coffee-shop simulation metrics (cash, debt, reputation, totalProfit,
 * totalStockouts, and CD benchmark outperformance) to one of the 5 endings in src/data/endings.json.
 */
export function evaluateEnding(state: GameState): EndingResult {
  const {
    cash,
    debt,
    reputation,
    totalProfit,
    totalStockouts,
    netCashPosition,
    cdBenchmarkValue,
  } = computeEndingMetrics(state);

  // 1. Insolvency: ran out of cash at any point.
  if (cash <= 0) {
    return getEndingById('cash-crunch-bankruptcy');
  }

  // 2. Trust breakdown: collapsed reputation or chronic stockouts destroying neighborhood loyalty.
  if (reputation <= 5 || (reputation < 30 && totalStockouts >= 6)) {
    return getEndingById('reputation-collapse');
  }

  // 3. Debt Zombie: survived to Month 24, but trapped under high-rate debt relative to cash or profits.
  const isOverLeveraged =
    (debt >= 15_000 && debt > cash * 1.1) ||
    (debt >= 15_000 && totalProfit < debt * 0.35) ||
    (debt > cash && totalProfit <= 0);

  if (isOverLeveraged) {
    return getEndingById('debt-zombie');
  }

  // 4. Resilient Titan: strong liquidity clearly beating the risk-free CD benchmark,
  // healthy reputation, solid cumulative profits, and rare stockouts.
  const isResilientTitan =
    cash >= 45_000 &&
    netCashPosition >= cdBenchmarkValue + 18_000 &&
    reputation >= 78 &&
    totalProfit >= 22_000 &&
    totalStockouts <= 3;

  if (isResilientTitan) {
    return getEndingById('resilient-titan');
  }

  // 5. Acquired by Competitor: kept the shop alive for 24 months, but margins or growth
  // remained too thin to stay independently dominant.
  return getEndingById('acquired-by-competitor');
}

export interface MonthlyHighlight {
  month: number;
  label: string;
  value: number;
}

export interface PostMortemReport {
  ending: EndingResult;
  metrics: EndingMetrics;
  monthsSurvived: number;
  totalRevenue: number;
  totalCupsSold: number;
  averagePrice: number;
  peakCash: MonthlyHighlight;
  lowestCash: MonthlyHighlight;
  peakDebt: MonthlyHighlight;
  rootCauses: string[];
  recommendations: string[];
}

/**
 * Generates a structured financial & operational post-mortem for the completed or failed run.
 */
export function generatePostMortem(state: GameState): PostMortemReport {
  const ending = evaluateEnding(state);
  const metrics = computeEndingMetrics(state);
  const history = state.history;
  const monthsSurvived = history.length;

  const totalRevenue =
    Math.round(history.reduce((sum, r) => sum + r.revenue, 0) * 100) / 100;
  const totalCupsSold = history.reduce((sum, r) => sum + r.unitsSold, 0);
  const averagePrice =
    monthsSurvived > 0
      ? Math.round(
          (history.reduce((sum, r) => sum + r.decision.price, 0) / monthsSurvived) *
            100,
        ) / 100
      : state.marketReferencePrice;

  let peakCash: MonthlyHighlight = { month: 0, label: 'Start', value: state.cash };
  let lowestCash: MonthlyHighlight = { month: 0, label: 'Start', value: state.cash };
  let peakDebt: MonthlyHighlight = { month: 0, label: 'Start', value: state.debt };

  if (history.length > 0) {
    peakCash = {
      month: history[0].month,
      label: history[0].label,
      value: history[0].endingCash,
    };
    lowestCash = { ...peakCash };
    peakDebt = {
      month: history[0].month,
      label: history[0].label,
      value: history[0].endingDebt,
    };

    for (const rec of history) {
      if (rec.endingCash > peakCash.value) {
        peakCash = { month: rec.month, label: rec.label, value: rec.endingCash };
      }
      if (rec.endingCash < lowestCash.value) {
        lowestCash = { month: rec.month, label: rec.label, value: rec.endingCash };
      }
      if (rec.endingDebt > peakDebt.value) {
        peakDebt = { month: rec.month, label: rec.label, value: rec.endingDebt };
      }
    }
  }

  const rootCauses: string[] = [];
  const recommendations: string[] = [];

  if (metrics.cash <= 0) {
    rootCauses.push(
      `Liquidity ran out in Month ${monthsSurvived} (${history[history.length - 1]?.label ?? 'N/A'}) with ending cash at $${metrics.cash.toFixed(0)}.`,
    );
    recommendations.push(
      'Keep a minimum 2-month cash runway before committing to large inventory orders or heavy marketing.',
    );
  }

  if (metrics.reputation <= 5) {
    rootCauses.push(
      `Customer reputation collapsed to ${metrics.reputation.toFixed(1)}/100, drying up repeat neighborhood foot traffic.`,
    );
  }

  if (metrics.totalStockouts > 0) {
    rootCauses.push(
      `Experienced ${metrics.totalStockouts} month(s) of unmet demand (${metrics.totalUnmetUnits.toLocaleString('en-US')} missed cups), triggering reputation penalties.`,
    );
    recommendations.push(
      'Account for the 1-month supplier lead time by ordering ahead of demand + safety buffer, and ensure staff capacity matches peak demand.',
    );
  } else {
    rootCauses.push(
      'Zero stockouts across the simulation preserved strong customer reliability and organic reputation growth.',
    );
  }

  if (metrics.totalInterestPaid > 1_000 || metrics.debt >= 15_000) {
    rootCauses.push(
      `Cumulative debt interest reached $${metrics.totalInterestPaid.toLocaleString('en-US')} (peak debt $${peakDebt.value.toLocaleString('en-US')}) as the Prime Rate climbed toward 8.25%.`,
    );
    recommendations.push(
      'Repay credit-line balances before Prime Rate hikes tighten your creditLimit and inflate monthly debt service.',
    );
  }

  if (metrics.totalProfit < 0) {
    rootCauses.push(
      `Cumulative net loss of -$${Math.abs(metrics.totalProfit).toLocaleString('en-US')} at an average cup price of $${averagePrice.toFixed(2)} eroded equity.`,
    );
    recommendations.push(
      'Adjust menu prices gradually alongside Food Away from Home CPI and Arabica/Dairy cost inflation to protect gross margins.',
    );
  } else {
    rootCauses.push(
      `Generated $${metrics.totalProfit.toLocaleString('en-US')} in cumulative net profit across ${totalCupsSold.toLocaleString('en-US')} cups sold.`,
    );
  }

  if (metrics.beatCdBenchmark) {
    rootCauses.push(
      `Net cash ($${metrics.netCashPosition.toLocaleString('en-US')}) outperformed the risk-free 12m CD benchmark ($${metrics.cdBenchmarkValue.toLocaleString('en-US')}) by +$${metrics.excessOverCd.toLocaleString('en-US')}.`,
    );
  } else {
    rootCauses.push(
      `Net cash ($${metrics.netCashPosition.toLocaleString('en-US')}) trailed a passive 12m CD ($${metrics.cdBenchmarkValue.toLocaleString('en-US')}) by $${Math.abs(metrics.excessOverCd).toLocaleString('en-US')}.`,
    );
    recommendations.push(
      'Evaluate unit economics and capital efficiency—operating risk must outperform passive risk-free yields.',
    );
  }

  if (!state.hasHaleEspresso && peakCash.value >= 30_000) {
    recommendations.push(
      'Consider investing in the Hale Espresso machine once cash exceeds $30k to cut per-cup COGS by 10% and raise barista throughput.',
    );
  }

  if (recommendations.length === 0) {
    recommendations.push(
      'Try Expert Mode or test an earlier Hale Espresso investment in your next Time Loop run to push margins even higher.',
    );
  }

  return {
    ending,
    metrics,
    monthsSurvived,
    totalRevenue,
    totalCupsSold,
    averagePrice,
    peakCash,
    lowestCash,
    peakDebt,
    rootCauses,
    recommendations,
  };
}
