import { useId, useState } from 'react';

export interface MonthlyDecision {
  /** Product selling price per unit in USD. */
  sellingPrice: number;
  /** Quantity of inventory units ordered for next-month delivery. */
  inventoryOrder: number;
  /** Monthly marketing expenditure in USD. */
  marketingBudget: number;
  /**
   * Net financing decision in USD:
   * - Negative: debt repayment
   * - Zero: no financing change
   * - Positive: new loan draw
   */
  loanAdjustment: number;
}

export interface SliderLimit {
  min: number;
  max: number;
  step: number;
}

export interface ControlPanelProps {
  /** Initial slider values. Defaults to reasonable sandbox starting values. */
  initialDecisions?: Partial<MonthlyDecision>;
  /** Optional min/max/step overrides for each slider. */
  limits?: Partial<Record<keyof MonthlyDecision, SliderLimit>>;
  /** Callback invoked when the user clicks "EXECUTE MONTH". */
  onExecuteMonth?: (decisions: MonthlyDecision) => void;
  /** Optional callback invoked whenever any slider changes. */
  onChange?: (decisions: MonthlyDecision) => void;
  /** Disables all sliders and the execute action (e.g., when simulation ends). */
  disabled?: boolean;
  /** Optional active simulation month shown in the panel header. */
  currentMonth?: number;
}

const DEFAULT_DECISIONS: MonthlyDecision = {
  sellingPrice: 25,
  inventoryOrder: 300,
  marketingBudget: 2000,
  loanAdjustment: 0,
};

const DEFAULT_LIMITS: Record<keyof MonthlyDecision, SliderLimit> = {
  sellingPrice: { min: 5, max: 100, step: 1 },
  inventoryOrder: { min: 0, max: 2000, step: 25 },
  marketingBudget: { min: 0, max: 15000, step: 250 },
  loanAdjustment: { min: -15000, max: 25000, step: 500 },
};

const SLIDER_STYLES = `
.terminal-slider {
  -webkit-appearance: none;
  appearance: none;
  width: 100%;
  height: 2px;
  background: #1e293b;
  outline: none;
  cursor: pointer;
}

.terminal-slider:disabled {
  cursor: not-allowed;
  opacity: 0.45;
}

.terminal-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 10px;
  height: 16px;
  background: #22d3ee;
  border: 1px solid #070b14;
  border-radius: 1px;
  cursor: pointer;
  transition: background-color 150ms ease;
}

.terminal-slider:hover:not(:disabled)::-webkit-slider-thumb {
  background: #67e8f9;
}

.terminal-slider:focus-visible::-webkit-slider-thumb {
  outline: 1px solid #22d3ee;
  outline-offset: 2px;
}

.terminal-slider::-moz-range-thumb {
  width: 10px;
  height: 16px;
  background: #22d3ee;
  border: 1px solid #070b14;
  border-radius: 1px;
  cursor: pointer;
  transition: background-color 150ms ease;
}

.terminal-slider:hover:not(:disabled)::-moz-range-thumb {
  background: #67e8f9;
}

.terminal-slider::-moz-range-track {
  height: 2px;
  background: #1e293b;
}
`;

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

function clampToRange(value: number, limit: SliderLimit): number {
  return Math.min(limit.max, Math.max(limit.min, value));
}

function getSliderFillPercent(value: number, limit: SliderLimit): number {
  if (limit.max <= limit.min) return 0;
  return ((value - limit.min) / (limit.max - limit.min)) * 100;
}

export function ControlPanel({
  initialDecisions,
  limits,
  onExecuteMonth,
  onChange,
  disabled = false,
  currentMonth,
}: ControlPanelProps) {
  const idPrefix = useId();

  const resolvedLimits: Record<keyof MonthlyDecision, SliderLimit> = {
    sellingPrice: limits?.sellingPrice ?? DEFAULT_LIMITS.sellingPrice,
    inventoryOrder: limits?.inventoryOrder ?? DEFAULT_LIMITS.inventoryOrder,
    marketingBudget: limits?.marketingBudget ?? DEFAULT_LIMITS.marketingBudget,
    loanAdjustment: limits?.loanAdjustment ?? DEFAULT_LIMITS.loanAdjustment,
  };

  const getStartingState = (): MonthlyDecision => ({
    sellingPrice: clampToRange(
      initialDecisions?.sellingPrice ?? DEFAULT_DECISIONS.sellingPrice,
      resolvedLimits.sellingPrice
    ),
    inventoryOrder: clampToRange(
      initialDecisions?.inventoryOrder ?? DEFAULT_DECISIONS.inventoryOrder,
      resolvedLimits.inventoryOrder
    ),
    marketingBudget: clampToRange(
      initialDecisions?.marketingBudget ?? DEFAULT_DECISIONS.marketingBudget,
      resolvedLimits.marketingBudget
    ),
    loanAdjustment: clampToRange(
      initialDecisions?.loanAdjustment ?? DEFAULT_DECISIONS.loanAdjustment,
      resolvedLimits.loanAdjustment
    ),
  });

  const [decisions, setDecisions] = useState<MonthlyDecision>(getStartingState);

  const updateDecision = (key: keyof MonthlyDecision, value: number) => {
    const next: MonthlyDecision = {
      ...decisions,
      [key]: value,
    };
    setDecisions(next);
    onChange?.(next);
  };

  const handleReset = () => {
    const resetValues = getStartingState();
    setDecisions(resetValues);
    onChange?.(resetValues);
  };

  const handleExecute = () => {
    if (disabled) return;
    onExecuteMonth?.(decisions);
  };

  const loanModeLabel =
    decisions.loanAdjustment > 0
      ? 'BORROW'
      : decisions.loanAdjustment < 0
        ? 'REPAY'
        : 'HOLD';

  const loanModeTone =
    decisions.loanAdjustment > 0
      ? 'text-amber-400'
      : decisions.loanAdjustment < 0
        ? 'text-emerald-400'
        : 'text-slate-400';

  const priceFill = getSliderFillPercent(
    decisions.sellingPrice,
    resolvedLimits.sellingPrice
  );
  const orderFill = getSliderFillPercent(
    decisions.inventoryOrder,
    resolvedLimits.inventoryOrder
  );
  const marketingFill = getSliderFillPercent(
    decisions.marketingBudget,
    resolvedLimits.marketingBudget
  );

  return (
    <>
      <style>{SLIDER_STYLES}</style>

      <aside
        aria-label="Monthly Executive Decisions"
        className="flex h-full w-full flex-col border border-slate-800 bg-[#0b1120] text-slate-100"
      >
        {/* Panel Header */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-[#070b14] px-4 py-3">
          <div>
            <div className="font-mono text-[10px] font-semibold tracking-[0.14em] text-cyan-400 uppercase">
              Decision Desk
            </div>
            <div className="mt-0.5 text-xs font-medium text-slate-300">
              {currentMonth !== undefined
                ? `Month ${String(currentMonth).padStart(2, '0')} Operating Directives`
                : 'Monthly Operating Directives'}
            </div>
          </div>

          <button
            type="button"
            onClick={handleReset}
            disabled={disabled}
            className="cursor-pointer font-mono text-[10px] font-medium tracking-wider text-slate-400 uppercase transition-colors hover:text-cyan-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Reset
          </button>
        </div>

        {/* Sliders List */}
        <div className="flex flex-1 flex-col divide-y divide-slate-800/90">
          {/* 1. Selling Price */}
          <div className="px-4 py-3.5">
            <div className="flex items-baseline justify-between gap-2">
              <label
                htmlFor={`${idPrefix}-selling-price`}
                className="font-mono text-[11px] font-semibold tracking-[0.1em] text-slate-300 uppercase"
              >
                Selling Price
              </label>
              <div className="flex items-baseline gap-1">
                <span className="font-mono text-base font-semibold text-slate-100 tabular-nums">
                  {formatCurrency(decisions.sellingPrice)}
                </span>
                <span className="font-mono text-[10px] text-slate-500">
                  / unit
                </span>
              </div>
            </div>

            <div className="mt-3">
              <input
                id={`${idPrefix}-selling-price`}
                type="range"
                className="terminal-slider"
                min={resolvedLimits.sellingPrice.min}
                max={resolvedLimits.sellingPrice.max}
                step={resolvedLimits.sellingPrice.step}
                value={decisions.sellingPrice}
                disabled={disabled}
                onChange={(event) =>
                  updateDecision('sellingPrice', Number(event.target.value))
                }
                style={{
                  background: `linear-gradient(to right, #22d3ee ${priceFill}%, #1e293b ${priceFill}%)`,
                }}
              />
            </div>

            <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] text-slate-500 tabular-nums">
              <span>{formatCurrency(resolvedLimits.sellingPrice.min)}</span>
              <span>USD / unit</span>
              <span>{formatCurrency(resolvedLimits.sellingPrice.max)}</span>
            </div>
          </div>

          {/* 2. Inventory Order */}
          <div className="px-4 py-3.5">
            <div className="flex items-baseline justify-between gap-2">
              <label
                htmlFor={`${idPrefix}-inventory-order`}
                className="font-mono text-[11px] font-semibold tracking-[0.1em] text-slate-300 uppercase"
              >
                Inventory Order
              </label>
              <div className="flex items-baseline gap-1">
                <span className="font-mono text-base font-semibold text-slate-100 tabular-nums">
                  {integerFormatter.format(decisions.inventoryOrder)}
                </span>
                <span className="font-mono text-[10px] text-slate-500">
                  units
                </span>
              </div>
            </div>

            <div className="mt-3">
              <input
                id={`${idPrefix}-inventory-order`}
                type="range"
                className="terminal-slider"
                min={resolvedLimits.inventoryOrder.min}
                max={resolvedLimits.inventoryOrder.max}
                step={resolvedLimits.inventoryOrder.step}
                value={decisions.inventoryOrder}
                disabled={disabled}
                onChange={(event) =>
                  updateDecision('inventoryOrder', Number(event.target.value))
                }
                style={{
                  background: `linear-gradient(to right, #22d3ee ${orderFill}%, #1e293b ${orderFill}%)`,
                }}
              />
            </div>

            <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] text-slate-500 tabular-nums">
              <span>{integerFormatter.format(resolvedLimits.inventoryOrder.min)}</span>
              <span>Next-month arrival</span>
              <span>
                {integerFormatter.format(resolvedLimits.inventoryOrder.max)} units
              </span>
            </div>
          </div>

          {/* 3. Marketing Budget */}
          <div className="px-4 py-3.5">
            <div className="flex items-baseline justify-between gap-2">
              <label
                htmlFor={`${idPrefix}-marketing-budget`}
                className="font-mono text-[11px] font-semibold tracking-[0.1em] text-slate-300 uppercase"
              >
                Marketing Budget
              </label>
              <div className="flex items-baseline gap-1">
                <span className="font-mono text-base font-semibold text-slate-100 tabular-nums">
                  {formatCurrency(decisions.marketingBudget)}
                </span>
                <span className="font-mono text-[10px] text-slate-500">
                  / mo
                </span>
              </div>
            </div>

            <div className="mt-3">
              <input
                id={`${idPrefix}-marketing-budget`}
                type="range"
                className="terminal-slider"
                min={resolvedLimits.marketingBudget.min}
                max={resolvedLimits.marketingBudget.max}
                step={resolvedLimits.marketingBudget.step}
                value={decisions.marketingBudget}
                disabled={disabled}
                onChange={(event) =>
                  updateDecision('marketingBudget', Number(event.target.value))
                }
                style={{
                  background: `linear-gradient(to right, #22d3ee ${marketingFill}%, #1e293b ${marketingFill}%)`,
                }}
              />
            </div>

            <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] text-slate-500 tabular-nums">
              <span>{formatCurrency(resolvedLimits.marketingBudget.min)}</span>
              <span>Monthly spend</span>
              <span>{formatCurrency(resolvedLimits.marketingBudget.max)}</span>
            </div>
          </div>

          {/* 4. Loan / Repayment */}
          <div className="px-4 py-3.5">
            <div className="flex items-baseline justify-between gap-2">
              <label
                htmlFor={`${idPrefix}-loan-adjustment`}
                className="font-mono text-[11px] font-semibold tracking-[0.1em] text-slate-300 uppercase"
              >
                Loan / Repayment
              </label>
              <div className="flex items-baseline gap-2">
                <span
                  className={`font-mono text-[10px] font-semibold tracking-wider uppercase ${loanModeTone}`}
                >
                  {loanModeLabel}
                </span>
                <span className="font-mono text-base font-semibold text-slate-100 tabular-nums">
                  {formatSignedCurrency(decisions.loanAdjustment)}
                </span>
              </div>
            </div>

            <div className="mt-3">
              <input
                id={`${idPrefix}-loan-adjustment`}
                type="range"
                className="terminal-slider"
                min={resolvedLimits.loanAdjustment.min}
                max={resolvedLimits.loanAdjustment.max}
                step={resolvedLimits.loanAdjustment.step}
                value={decisions.loanAdjustment}
                disabled={disabled}
                onChange={(event) =>
                  updateDecision('loanAdjustment', Number(event.target.value))
                }
              />
            </div>

            <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] text-slate-500 tabular-nums">
              <span>
                {formatSignedCurrency(resolvedLimits.loanAdjustment.min)}
              </span>
              <span>$0</span>
              <span>
                {formatSignedCurrency(resolvedLimits.loanAdjustment.max)}
              </span>
            </div>
          </div>
        </div>

        {/* Action Footer */}
        <div className="border-t border-slate-800 bg-[#070b14] p-4">
          <button
            type="button"
            onClick={handleExecute}
            disabled={disabled}
            className="w-full cursor-pointer rounded-sm border border-cyan-400 bg-cyan-400 px-4 py-2.5 font-mono text-xs font-bold tracking-[0.16em] text-[#070b14] uppercase transition-colors hover:border-cyan-300 hover:bg-cyan-300 focus:outline-none focus-visible:ring-1 focus-visible:ring-cyan-300 focus-visible:ring-offset-1 focus-visible:ring-offset-[#070b14] disabled:cursor-not-allowed disabled:border-slate-700 disabled:bg-slate-800 disabled:text-slate-500"
          >
            Execute Month
          </button>
        </div>
      </aside>
    </>
  );
}

export default ControlPanel;
