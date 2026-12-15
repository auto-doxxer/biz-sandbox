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
