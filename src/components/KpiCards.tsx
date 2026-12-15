export interface KpiCardsProps {
  /** Current cash balance in USD. Defaults to 48500. */
  cash?: number;
  /** Estimated cash runway in months. Below 3 triggers a subtle red warning/pulse state. Defaults to 6.4. */
  cashRunwayMonths?: number;
  /** Previous-month cash percentage change (e.g., -4.2 for -4.2%). Defaults to 4.2. */
  cashChangePct?: number;

  /** Current on-hand inventory quantity in units. Defaults to 1240. */
  inventory?: number;
  /** Inventory units currently in transit (arriving next month). Defaults to 350. */
  inventoryInTransit?: number;
  /** Previous-month inventory change in units (e.g., 120 or -85). Defaults to 120. */
  inventoryChange?: number;

  /** Total outstanding debt in USD. Defaults to 25000. */
  totalDebt?: number;
  /** Previous-month debt change in USD (negative indicates debt paydown). Defaults to -1500. */
  debtChange?: number;

  /** Company reputation score from 0 to 100. Defaults to 78. */
  reputation?: number;
  /** Previous-month reputation score point change (e.g., 2 or -5). Defaults to 2. */
  reputationChange?: number;
}

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

const integerFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 0,
});

function formatCurrency(value: number): string {
  return currencyFormatter.format(value);
}

function formatSignedCurrency(value: number): string {
  if (value === 0) return '$0';
  const sign = value > 0 ? '+' : '-';
  return `${sign}${currencyFormatter.format(Math.abs(value))}`;
}

function formatSignedPercent(value: number): string {
  if (value === 0) return '0.0%';
  const sign = value > 0 ? '+' : '-';
  return `${sign}${Math.abs(value).toFixed(1)}%`;
}

function formatSignedUnits(value: number): string {
  if (value === 0) return '0 units';
  const sign = value > 0 ? '+' : '-';
  return `${sign}${integerFormatter.format(Math.abs(value))} units`;
}

function formatSignedPoints(value: number): string {
  if (value === 0) return '0 pts';
  const sign = value > 0 ? '+' : '-';
  return `${sign}${Math.abs(value)} pts`;
}

function formatRunway(months: number): string {
  if (!Number.isFinite(months)) return '24+ mo';
  return `${Math.max(0, months).toFixed(1)} mo`;
}

function getDeltaTone(value: number, invertSentiment = false): string {
  if (value === 0) return 'text-slate-400';
  const isPositive = invertSentiment ? value < 0 : value > 0;
  return isPositive ? 'text-emerald-400' : 'text-rose-400';
}

function getDeltaArrow(value: number): string {
  if (value > 0) return '▲';
  if (value < 0) return '▼';
  return '—';
}

export function KpiCards({
  cash = 48500,
  cashRunwayMonths = 6.4,
  cashChangePct = 4.2,
  inventory = 1240,
  inventoryInTransit = 350,
  inventoryChange = 120,
  totalDebt = 25000,
  debtChange = -1500,
  reputation = 78,
  reputationChange = 2,
}: KpiCardsProps) {
  const isLowRunway =
    Number.isFinite(cashRunwayMonths) && cashRunwayMonths < 3;
  const clampedReputation = Math.min(100, Math.max(0, Math.round(reputation)));

  const reputationBarColor =
    clampedReputation < 30
      ? 'bg-rose-500'
      : clampedReputation < 55
        ? 'bg-amber-400'
        : 'bg-cyan-400';

  return (
    <section
      aria-label="Key Performance Indicators"
      className="w-full border-b border-slate-800 bg-[#0b1120] text-slate-100"
    >
      <div className="grid w-full grid-cols-1 gap-px bg-slate-800 sm:grid-cols-2 lg:grid-cols-4">
        {/* 1. CASH */}
        <article
          className={`relative flex flex-col justify-between px-4 py-3.5 transition-colors lg:px-5 ${
            isLowRunway ? 'bg-rose-950/20' : 'bg-[#0b1120]'
          }`}
        >
          {isLowRunway && (
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-[2px] animate-pulse bg-rose-500"
              aria-hidden="true"
            />
          )}

          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-semibold tracking-[0.14em] text-slate-400 uppercase">
              Cash
            </span>
            <span
              className={`font-mono text-[11px] font-medium tabular-nums ${getDeltaTone(cashChangePct)}`}
            >
              <span className="mr-1 text-[9px]" aria-hidden="true">
                {getDeltaArrow(cashChangePct)}
              </span>
              {formatSignedPercent(cashChangePct)}{' '}
              <span className="text-[10px] text-slate-500">MoM</span>
            </span>
          </div>

          <div className="mt-2 font-mono text-2xl leading-none font-semibold tracking-tight text-slate-100 tabular-nums">
            {formatCurrency(cash)}
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-slate-800/80 pt-2">
            <span className="font-mono text-[10px] tracking-wider text-slate-500 uppercase">
              Cash Runway
            </span>
            <div className="flex items-center gap-2">
              {isLowRunway && (
                <span className="animate-pulse font-mono text-[10px] font-semibold tracking-wider text-rose-400 uppercase">
                  Low
                </span>
              )}
              <span
                className={`font-mono text-xs font-semibold tabular-nums ${
                  isLowRunway ? 'text-rose-400' : 'text-cyan-400'
                }`}
              >
                {formatRunway(cashRunwayMonths)}
              </span>
            </div>
          </div>
        </article>

        {/* 2. INVENTORY */}
        <article className="flex flex-col justify-between bg-[#0b1120] px-4 py-3.5 lg:px-5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-semibold tracking-[0.14em] text-slate-400 uppercase">
              Inventory
            </span>
            <span
              className={`font-mono text-[11px] font-medium tabular-nums ${getDeltaTone(inventoryChange)}`}
            >
              <span className="mr-1 text-[9px]" aria-hidden="true">
                {getDeltaArrow(inventoryChange)}
              </span>
              {formatSignedUnits(inventoryChange)}
            </span>
          </div>

          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="font-mono text-2xl leading-none font-semibold tracking-tight text-slate-100 tabular-nums">
              {integerFormatter.format(Math.max(0, inventory))}
            </span>
            <span className="font-mono text-xs text-slate-500">units</span>
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-slate-800/80 pt-2">
            <span className="font-mono text-[10px] tracking-wider text-slate-500 uppercase">
              In Transit
            </span>
            <span className="font-mono text-xs font-medium text-cyan-400 tabular-nums">
              +{integerFormatter.format(Math.max(0, inventoryInTransit))} units
            </span>
          </div>
        </article>

        {/* 3. TOTAL DEBT */}
        <article className="flex flex-col justify-between bg-[#0b1120] px-4 py-3.5 lg:px-5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-semibold tracking-[0.14em] text-slate-400 uppercase">
              Total Debt
            </span>
            <span
              className={`font-mono text-[11px] font-medium tabular-nums ${getDeltaTone(debtChange, true)}`}
            >
              <span className="mr-1 text-[9px]" aria-hidden="true">
                {getDeltaArrow(debtChange)}
              </span>
              {formatSignedCurrency(debtChange)}
            </span>
          </div>

          <div className="mt-2 font-mono text-2xl leading-none font-semibold tracking-tight text-slate-100 tabular-nums">
            {formatCurrency(Math.max(0, totalDebt))}
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-slate-800/80 pt-2">
            <span className="font-mono text-[10px] tracking-wider text-slate-500 uppercase">
              Obligation Status
            </span>
            <span className="font-mono text-xs font-medium text-slate-300 tabular-nums">
              {totalDebt <= 0
                ? 'Debt-Free'
                : debtChange < 0
                  ? 'Deleveraging'
                  : debtChange > 0
                    ? 'Expanding'
                    : 'Unchanged'}
            </span>
          </div>
        </article>

        {/* 4. REPUTATION */}
        <article className="flex flex-col justify-between bg-[#0b1120] px-4 py-3.5 lg:px-5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-semibold tracking-[0.14em] text-slate-400 uppercase">
              Reputation
            </span>
            <span
              className={`font-mono text-[11px] font-medium tabular-nums ${getDeltaTone(reputationChange)}`}
            >
              <span className="mr-1 text-[9px]" aria-hidden="true">
                {getDeltaArrow(reputationChange)}
              </span>
              {formatSignedPoints(reputationChange)}
            </span>
          </div>

          <div className="mt-2 flex items-baseline gap-1">
            <span className="font-mono text-2xl leading-none font-semibold tracking-tight text-slate-100 tabular-nums">
              {clampedReputation}
            </span>
            <span className="font-mono text-xs text-slate-500">/100</span>
          </div>

          <div className="mt-3 border-t border-slate-800/80 pt-2">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="font-mono text-[10px] tracking-wider text-slate-500 uppercase">
                Market Standing
              </span>
              <span className="font-mono text-[11px] font-medium text-slate-300 tabular-nums">
                {clampedReputation >= 75
                  ? 'Strong'
                  : clampedReputation >= 50
                    ? 'Stable'
                    : clampedReputation >= 30
                      ? 'At Risk'
                      : 'Critical'}
              </span>
            </div>
            <div
              className="h-[2px] w-full overflow-hidden bg-slate-800"
              role="progressbar"
              aria-label="Company reputation score"
              aria-valuenow={clampedReputation}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className={`h-full transition-[width] duration-300 ease-out ${reputationBarColor}`}
                style={{ width: `${clampedReputation}%` }}
              />
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}

export default KpiCards;
