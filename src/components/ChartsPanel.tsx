import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export interface CashProfitPoint {
  /** Month label shown on the X-axis (e.g., "M01" or "Jan 22"). */
  month: string;
  /** End-of-month cash balance in USD. */
  cash: number;
  /** Monthly net profit or loss in USD. */
  profit: number;
}

export interface DemandInventoryPoint {
  /** Month label shown on the X-axis (e.g., "M01" or "Jan 22"). */
  month: string;
  /** Customer demand in units. */
  demand: number;
  /** Available on-hand inventory in units. */
  inventory: number;
}

export interface ChartsPanelProps {
  /** Cash balance and profit history. Uses mock preview data when omitted. */
  cashProfitHistory?: CashProfitPoint[];
  /** Customer demand and available inventory history. Uses mock preview data when omitted. */
  demandInventoryHistory?: DemandInventoryPoint[];
}

const DEFAULT_CASH_PROFIT_HISTORY: CashProfitPoint[] = [
  { month: 'M01', cash: 45000, profit: 3200 },
  { month: 'M02', cash: 47800, profit: 2800 },
  { month: 'M03', cash: 49100, profit: 1300 },
  { month: 'M04', cash: 46900, profit: -2200 },
  { month: 'M05', cash: 45800, profit: -1100 },
  { month: 'M06', cash: 48500, profit: 2700 },
];

const DEFAULT_DEMAND_INVENTORY_HISTORY: DemandInventoryPoint[] = [
  { month: 'M01', demand: 920, inventory: 1100 },
  { month: 'M02', demand: 1040, inventory: 1080 },
  { month: 'M03', demand: 1180, inventory: 960 },
  { month: 'M04', demand: 1260, inventory: 1020 },
  { month: 'M05', demand: 1090, inventory: 1210 },
  { month: 'M06', demand: 1150, inventory: 1240 },
];

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

const integerFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 0,
});

function formatCompactUsd(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1_000_000) {
    return `${sign}$${(abs / 1_000_000).toFixed(1)}M`;
  }
  if (abs >= 1_000) {
    const k = abs / 1_000;
    return `${sign}$${Number.isInteger(k) ? k : k.toFixed(1)}k`;
  }
  return `${sign}$${abs}`;
}

function formatCompactUnits(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1_000) {
    const k = abs / 1_000;
    return `${Number.isInteger(k) ? k : k.toFixed(1)}k`;
  }
  return `${value}`;
}

interface TooltipEntry<T> {
  dataKey?: string | number;
  name?: string;
  value?: number;
  payload?: T;
}

interface CustomTooltipProps<T> {
  active?: boolean;
  label?: string | number;
  payload?: ReadonlyArray<TooltipEntry<T>>;
}

function CashProfitTooltip({
  active,
  label,
  payload,
}: CustomTooltipProps<CashProfitPoint>) {
  if (!active || !payload || payload.length === 0) return null;

  const cashValue = payload.find((entry) => entry.dataKey === 'cash')?.value;
  const profitValue = payload.find(
    (entry) => entry.dataKey === 'profit'
  )?.value;

  return (
    <div className="min-w-[168px] border border-slate-700 bg-[#070b14] px-3 py-2 text-left font-mono text-xs text-slate-100">
      <div className="mb-1.5 border-b border-slate-800 pb-1 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
        Period {label}
      </div>
      <div className="space-y-1 tabular-nums">
        {cashValue !== undefined && (
          <div className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-[11px] text-slate-300">
              <span className="inline-block h-2 w-2 bg-cyan-400" />
              Cash
            </span>
            <span className="font-semibold text-cyan-400">
              {currencyFormatter.format(cashValue)}
            </span>
          </div>
        )}
        {profitValue !== undefined && (
          <div className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-[11px] text-slate-300">
              <span className="inline-block h-2 w-2 bg-emerald-400" />
              Profit
            </span>
            <span
              className={`font-semibold ${
                profitValue < 0 ? 'text-rose-400' : 'text-emerald-400'
              }`}
            >
              {profitValue > 0 ? '+' : ''}
              {currencyFormatter.format(profitValue)}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

function DemandInventoryTooltip({
  active,
  label,
  payload,
}: CustomTooltipProps<DemandInventoryPoint>) {
  if (!active || !payload || payload.length === 0) return null;

  const demandValue = payload.find(
    (entry) => entry.dataKey === 'demand'
  )?.value;
  const inventoryValue = payload.find(
    (entry) => entry.dataKey === 'inventory'
  )?.value;

  const balance =
    inventoryValue !== undefined && demandValue !== undefined
      ? inventoryValue - demandValue
      : undefined;

  return (
    <div className="min-w-[184px] border border-slate-700 bg-[#070b14] px-3 py-2 text-left font-mono text-xs text-slate-100">
      <div className="mb-1.5 border-b border-slate-800 pb-1 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
        Period {label}
      </div>
      <div className="space-y-1 tabular-nums">
        {demandValue !== undefined && (
          <div className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-[11px] text-slate-300">
              <span className="inline-block h-2 w-2 bg-amber-400" />
              Demand
            </span>
            <span className="font-semibold text-amber-400">
              {integerFormatter.format(demandValue)} u
            </span>
          </div>
        )}
        {inventoryValue !== undefined && (
          <div className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-[11px] text-slate-300">
              <span className="inline-block h-2 w-2 bg-cyan-400" />
              Inventory
            </span>
            <span className="font-semibold text-cyan-400">
              {integerFormatter.format(inventoryValue)} u
            </span>
          </div>
        )}
        {balance !== undefined && (
          <div className="mt-1.5 flex items-center justify-between gap-4 border-t border-slate-800 pt-1.5 text-[11px]">
            <span className="text-slate-400">
              {balance < 0 ? 'Shortage' : 'Surplus'}
            </span>
            <span
              className={`font-semibold ${
                balance < 0 ? 'text-rose-400' : 'text-slate-200'
              }`}
            >
              {balance > 0 ? '+' : ''}
              {integerFormatter.format(balance)} u
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

function EmptyChartState({ message }: { message: string }) {
  return (
    <div className="flex h-[185px] w-full items-center justify-center border border-dashed border-slate-800 bg-[#070b14]/60 px-4 text-center">
      <span className="font-mono text-[11px] tracking-wider text-slate-500 uppercase">
        {message}
      </span>
    </div>
  );
}

export function ChartsPanel({
  cashProfitHistory = DEFAULT_CASH_PROFIT_HISTORY,
  demandInventoryHistory = DEFAULT_DEMAND_INVENTORY_HISTORY,
}: ChartsPanelProps) {
  const latestDemandPoint =
    demandInventoryHistory.length > 0
      ? demandInventoryHistory[demandInventoryHistory.length - 1]
      : undefined;
  const latestBalance = latestDemandPoint
    ? latestDemandPoint.inventory - latestDemandPoint.demand
    : undefined;

  return (
    <section
      aria-label="Financial and Operations Charts"
      className="flex h-full w-full flex-col divide-y divide-slate-800 border border-slate-800 bg-[#0b1120] text-slate-100"
    >
      {/* 1. CASH & PROFIT TRENDS */}
      <div className="flex flex-1 flex-col">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#070b14] px-4 py-2.5">
          <div>
            <div className="font-mono text-[10px] font-semibold tracking-[0.14em] text-cyan-400 uppercase">
              Liquidity &amp; Earnings
            </div>
            <div className="mt-0.5 text-xs font-medium text-slate-200">
              Cash Balance &amp; Monthly Profit (USD)
            </div>
          </div>

          <div className="flex items-center gap-4 font-mono text-[10px] tracking-wider text-slate-400 uppercase">
            <span className="flex items-center gap-1.5">
              <span
                className="inline-block h-[2px] w-3 bg-cyan-400"
                aria-hidden="true"
              />
              Cash Balance
            </span>
            <span className="flex items-center gap-1.5">
              <span
                className="inline-block h-[2px] w-3 bg-emerald-400"
                aria-hidden="true"
              />
              Profit
            </span>
          </div>
        </div>

        <div className="flex-1 px-3 py-3 sm:px-4">
          {cashProfitHistory.length === 0 ? (
            <EmptyChartState message="No financial history yet — execute month to plot cash and profit" />
          ) : (
            <div className="h-[185px] w-full min-w-0 sm:h-[205px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={cashProfitHistory}
                  margin={{ top: 8, right: 12, left: 4, bottom: 0 }}
                >
                  <CartesianGrid
                    stroke="#1e293b"
                    strokeDasharray="2 4"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="month"
                    stroke="#475569"
                    tick={{
                      fill: '#94a3b8',
                      fontSize: 10,
                      fontFamily: 'ui-monospace, Consolas, monospace',
                    }}
                    tickLine={false}
                    axisLine={{ stroke: '#1e293b' }}
                  />
                  <YAxis
                    stroke="#475569"
                    tickFormatter={formatCompactUsd}
                    tick={{
                      fill: '#94a3b8',
                      fontSize: 10,
                      fontFamily: 'ui-monospace, Consolas, monospace',
                    }}
                    tickLine={false}
                    axisLine={false}
                    width={52}
                  />
                  <ReferenceLine
                    y={0}
                    stroke="#334155"
                    strokeDasharray="3 3"
                  />
                  <Tooltip
                    content={<CashProfitTooltip />}
                    cursor={{ stroke: '#334155', strokeWidth: 1 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="cash"
                    name="Cash Balance"
                    stroke="#22d3ee"
                    strokeWidth={2}
                    dot={{ r: 2.5, fill: '#22d3ee', strokeWidth: 0 }}
                    activeDot={{
                      r: 4,
                      fill: '#22d3ee',
                      stroke: '#0b1120',
                      strokeWidth: 1.5,
                    }}
                    isAnimationActive={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="profit"
                    name="Profit"
                    stroke="#34d399"
                    strokeWidth={2}
                    dot={{ r: 2.5, fill: '#34d399', strokeWidth: 0 }}
                    activeDot={{
                      r: 4,
                      fill: '#34d399',
                      stroke: '#0b1120',
                      strokeWidth: 1.5,
                    }}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* 2. DEMAND VS INVENTORY */}
      <div className="flex flex-1 flex-col">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#070b14] px-4 py-2.5">
          <div>
            <div className="font-mono text-[10px] font-semibold tracking-[0.14em] text-cyan-400 uppercase">
              Supply &amp; Fulfillment
            </div>
            <div className="mt-0.5 text-xs font-medium text-slate-200">
              Customer Demand vs Available Inventory (Units)
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 font-mono text-[10px] tracking-wider text-slate-400 uppercase">
            <span className="flex items-center gap-1.5">
              <span
                className="inline-block h-2.5 w-2.5 border border-cyan-400/80 bg-cyan-500/25"
                aria-hidden="true"
              />
              Available Inventory
            </span>
            <span className="flex items-center gap-1.5">
              <span
                className="inline-block h-[2px] w-3 bg-amber-400"
                aria-hidden="true"
              />
              Customer Demand
            </span>
            {latestBalance !== undefined && (
              <span
                className={`border-l border-slate-800 pl-3 font-semibold tabular-nums ${
                  latestBalance < 0 ? 'text-rose-400' : 'text-slate-300'
                }`}
              >
                {latestBalance < 0
                  ? `Shortage ${integerFormatter.format(latestBalance)} u`
                  : `Surplus +${integerFormatter.format(latestBalance)} u`}
              </span>
            )}
          </div>
        </div>

        <div className="flex-1 px-3 py-3 sm:px-4">
          {demandInventoryHistory.length === 0 ? (
            <EmptyChartState message="No supply history yet — execute month to compare demand and inventory" />
          ) : (
            <div className="h-[185px] w-full min-w-0 sm:h-[205px]">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={demandInventoryHistory}
                  margin={{ top: 8, right: 12, left: 4, bottom: 0 }}
                >
                  <CartesianGrid
                    stroke="#1e293b"
                    strokeDasharray="2 4"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="month"
                    stroke="#475569"
                    tick={{
                      fill: '#94a3b8',
                      fontSize: 10,
                      fontFamily: 'ui-monospace, Consolas, monospace',
                    }}
                    tickLine={false}
                    axisLine={{ stroke: '#1e293b' }}
                  />
                  <YAxis
                    stroke="#475569"
                    tickFormatter={formatCompactUnits}
                    tick={{
                      fill: '#94a3b8',
                      fontSize: 10,
                      fontFamily: 'ui-monospace, Consolas, monospace',
                    }}
                    tickLine={false}
                    axisLine={false}
                    width={46}
                  />
                  <Tooltip
                    content={<DemandInventoryTooltip />}
                    cursor={{ fill: '#1e293b', fillOpacity: 0.35 }}
                  />
                  <Bar
                    dataKey="inventory"
                    name="Available Inventory"
                    fill="#0891b2"
                    fillOpacity={0.32}
                    stroke="#22d3ee"
                    strokeWidth={1}
                    barSize={26}
                    isAnimationActive={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="demand"
                    name="Customer Demand"
                    stroke="#f59e0b"
                    strokeWidth={2}
                    dot={{ r: 3, fill: '#f59e0b', strokeWidth: 0 }}
                    activeDot={{
                      r: 4.5,
                      fill: '#f59e0b',
                      stroke: '#0b1120',
                      strokeWidth: 1.5,
                    }}
                    isAnimationActive={false}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default ChartsPanel;
