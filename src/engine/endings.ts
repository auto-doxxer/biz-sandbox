import endingsData from '../data/endings.json' with { type: 'json' };
import type { EndingResult, GameState } from '../types/game.ts';

const ENDINGS = endingsData as EndingResult[];

export interface EndingMetrics {
  cash: number;
  debt: number;
  reputation: number;
  totalProfit: number;
  totalStockouts: number;
  totalUnmetUnits: number;
  totalInterestPaid: number;
  netCashPosition: number;
}

function getEndingById(id: string): EndingResult {
  const found = ENDINGS.find((ending) => ending.id === id);
  if (!found) {
    throw new Error(`Missing ending definition for id "${id}" in src/data/endings.json`);
  }
  return found;
}

/**
 * Aggregates final performance metrics from the completed simulation state.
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

  return {
    cash: state.cash,
    debt: state.debt,
    reputation: state.reputation,
    totalProfit,
    totalStockouts,
    totalUnmetUnits,
    totalInterestPaid,
    netCashPosition: Math.round((state.cash - state.debt) * 100) / 100,
  };
}

/**
 * Maps final simulation metrics (cash, debt, reputation, totalProfit, totalStockouts)
 * to one of the 5 ending archetypes defined in src/data/endings.json.
 */
export function evaluateEnding(state: GameState): EndingResult {
  const { cash, debt, reputation, totalProfit, totalStockouts, netCashPosition } =
    computeEndingMetrics(state);

  // 1. Insolvency: ran out of cash at any point.
  if (cash <= 0) {
    return getEndingById('cash-crunch-bankruptcy');
  }

  // 2. Trust breakdown: collapsed reputation or chronic stockouts destroying brand equity.
  if (reputation <= 5 || (reputation < 30 && totalStockouts >= 6)) {
    return getEndingById('reputation-collapse');
  }

  // 3. Debt Zombie: survived to the end, but buried under heavy debt relative to cash or profits.
  const isOverLeveraged =
    (debt > 60_000 && debt > cash * 1.25) ||
    (debt > 50_000 && totalProfit < debt * 0.35) ||
    (debt > cash && totalProfit <= 0);

  if (isOverLeveraged) {
    return getEndingById('debt-zombie');
  }

  // 4. Resilient Titan: strong liquidity, low/manageable debt, high reputation, solid profits, rare stockouts.
  const isResilientTitan =
    cash >= 60_000 &&
    netCashPosition >= 40_000 &&
    reputation >= 75 &&
    totalProfit >= 30_000 &&
    totalStockouts <= 3;

  if (isResilientTitan) {
    return getEndingById('resilient-titan');
  }

  // 5. Acquired by Competitor: survived with a viable business, but lacked independent breakout strength.
  return getEndingById('acquired-by-competitor');
}
