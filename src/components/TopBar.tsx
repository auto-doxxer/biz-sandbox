import { useEffect, useId, useState } from 'react';
import { Database, X } from 'lucide-react';

export interface TopBarProps {
  /** Current simulation month (1-based). Defaults to 1. */
  currentMonth?: number;
  /** Total number of months in the simulation. Defaults to 24. */
  totalMonths?: number;
  /**
   * Optional progress bar percentage (0–100).
   * When omitted, automatically derived from currentMonth / totalMonths.
   */
  progressPercent?: number;
  /** Optional calendar label for the active month (e.g., "Jan 2022"). */
  dateLabel?: string;
  /** Economic news headline(s) displayed in the scrolling ticker. */
  newsHeadline?: string | string[];
  /** Optional scenario title displayed in the Data & Model modal. */
  scenarioName?: string;
}

const DEFAULT_HEADLINES = [
  'U.S. CPI inflation rises to 7.5% YoY as supply chain bottlenecks push wholesale input costs higher.',
  'Bank Prime Loan Rate holds steady ahead of anticipated Federal Reserve tightening.',
  'Consumer price sensitivity increases amid elevated inflation; supplier lead times remain stretched at 30 days.',
];

const TICKER_KEYFRAMES = `
@keyframes topbar-terminal-ticker {
  0% {
    transform: translate3d(0, 0, 0);
  }
  100% {
    transform: translate3d(-50%, 0, 0);
  }
}

.topbar-ticker-track {
  display: flex;
  width: max-content;
  animation-name: topbar-terminal-ticker;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
  animation-delay: 1.5s;
  will-change: transform;
}

.topbar-ticker-viewport:hover .topbar-ticker-track {
  animation-play-state: paused;
}

@media (prefers-reduced-motion: reduce) {
  .topbar-ticker-track {
    animation: none;
  }
}
`;

export function TopBar({
  currentMonth = 1,
  totalMonths = 24,
  progressPercent,
  dateLabel,
  newsHeadline,
  scenarioName = 'U.S. Inflation Surge (24-Month Regime)',
}: TopBarProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const modalTitleId = useId();

  const safeTotal = Math.max(1, totalMonths);
  const clampedMonth = Math.min(Math.max(0, currentMonth), safeTotal);
  const computedProgress =
    progressPercent !== undefined
      ? Math.min(100, Math.max(0, progressPercent))
      : Math.min(100, Math.max(0, (clampedMonth / safeTotal) * 100));

  const formattedMonth = String(clampedMonth).padStart(2, '0');
  const formattedTotal = String(safeTotal).padStart(2, '0');

  const headlines =
    newsHeadline === undefined
      ? DEFAULT_HEADLINES
      : Array.isArray(newsHeadline)
        ? newsHeadline.filter((item) => item.trim().length > 0)
        : newsHeadline.trim().length > 0
          ? [newsHeadline.trim()]
          : DEFAULT_HEADLINES;

  const activeHeadlines = headlines.length > 0 ? headlines : DEFAULT_HEADLINES;

  // Scale scroll duration by total character count for consistent, readable terminal pacing
  const totalChars = activeHeadlines.reduce(
    (sum, item) => sum + item.length,
    0
  );
  const tickerDurationSeconds = Math.max(28, Math.round(totalChars * 0.16));

  useEffect(() => {
    if (!isModalOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsModalOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isModalOpen]);

  return (
    <>
      <style>{TICKER_KEYFRAMES}</style>

      <header className="w-full max-w-full overflow-x-hidden border-b border-slate-800 bg-[#0b1120] text-slate-100">
        <div className="mx-auto flex w-full max-w-full flex-col md:h-12 md:flex-row md:items-stretch">
          {/* Mobile top row wrapper; transparent on desktop via md:contents */}
          <div className="flex items-center justify-between border-b border-slate-800/80 px-4 py-2 md:contents">
            {/* 1. MONTH PROGRESS */}
            <div className="flex shrink-0 flex-col justify-center gap-1.5 md:order-1 md:w-56 md:border-r md:border-slate-800 md:px-4 md:py-1.5 lg:w-64 lg:px-5">
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-mono text-xs font-semibold tracking-tight text-slate-100 tabular-nums">
                  Month {formattedMonth}{' '}
                  <span className="font-normal text-slate-500">
                    of {formattedTotal}
                  </span>
                </span>

                <span className="font-mono text-[11px] font-medium tracking-wider text-slate-400 uppercase tabular-nums">
                  {dateLabel ? dateLabel : `${Math.round(computedProgress)}%`}
                </span>
              </div>

              <div
                className="h-[2px] w-full overflow-hidden bg-slate-800"
                role="progressbar"
                aria-label="Simulation month progress"
                aria-valuenow={Math.round(computedProgress)}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="h-full bg-cyan-400 transition-[width] duration-300 ease-out"
                  style={{ width: `${computedProgress}%` }}
                />
              </div>
            </div>

            {/* 3. DATA & MODEL */}
            <div className="flex shrink-0 items-center md:order-3 md:border-l md:border-slate-800 md:px-3 lg:px-4">
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm px-2 py-1 text-xs font-medium tracking-wide text-slate-300 transition-colors hover:bg-slate-800/60 hover:text-cyan-400 focus:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400"
                aria-haspopup="dialog"
                aria-expanded={isModalOpen}
              >
                <Database
                  className="h-3.5 w-3.5 text-slate-400 transition-colors"
                  aria-hidden="true"
                />
                <span>Data &amp; Model</span>
              </button>
            </div>
          </div>

          {/* 2. NEWS TICKER */}
          <div className="flex min-w-0 flex-1 items-center overflow-hidden bg-[#070b14] md:order-2">
            <div className="z-10 flex shrink-0 items-center self-stretch border-r border-slate-800/90 bg-[#0b1120] px-3 py-2 md:py-0">
              <span className="font-mono text-[10px] font-semibold tracking-[0.14em] text-cyan-400 uppercase">
                Market News
              </span>
            </div>

            <div
              className="topbar-ticker-viewport relative min-w-0 flex-1 overflow-hidden py-2 md:py-0"
              aria-live="polite"
            >
              <div
                className="pointer-events-none absolute inset-y-0 left-0 z-10 w-4 bg-gradient-to-r from-[#070b14] to-transparent"
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute inset-y-0 right-0 z-10 w-6 bg-gradient-to-l from-[#070b14] to-transparent"
                aria-hidden="true"
              />

              <div
                className="topbar-ticker-track"
                style={{ animationDuration: `${tickerDurationSeconds}s` }}
              >
                {/* Primary headline track */}
                <div className="flex min-w-full shrink-0 items-center gap-10 pr-10 pl-4">
                  {activeHeadlines.map((headline, index) => (
                    <span
                      key={`ticker-a-${index}`}
                      className="inline-flex items-center gap-3 text-xs font-normal whitespace-nowrap text-slate-300"
                    >
                      <span>{headline}</span>
                      <span
                        className="font-mono text-[10px] text-slate-600"
                        aria-hidden="true"
                      >
                        |
                      </span>
                    </span>
                  ))}
                </div>

                {/* Duplicate track for seamless continuous looping */}
                <div
                  className="flex min-w-full shrink-0 items-center gap-10 pr-10 pl-4"
                  aria-hidden="true"
                >
                  {activeHeadlines.map((headline, index) => (
                    <span
                      key={`ticker-b-${index}`}
                      className="inline-flex items-center gap-3 text-xs font-normal whitespace-nowrap text-slate-300"
                    >
                      <span>{headline}</span>
                      <span className="font-mono text-[10px] text-slate-600">
                        |
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Data & Model Transparency Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby={modalTitleId}
          onClick={() => setIsModalOpen(false)}
        >
          <div
            className="w-full max-w-xl border border-slate-700/90 bg-[#0b1120] text-left text-slate-100"
            onClick={(event) => event.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-4 border-b border-slate-800 px-5 py-4">
              <div>
                <div className="font-mono text-[10px] font-semibold tracking-[0.14em] text-cyan-400 uppercase">
                  Methodology &amp; Transparency
                </div>
                <div
                  id={modalTitleId}
                  role="heading"
                  aria-level={2}
                  className="mt-1 text-base leading-tight font-semibold tracking-tight text-slate-100"
                >
                  Data Sources &amp; Simulation Model
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  Active scenario: {scenarioName}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="cursor-pointer rounded-sm p-1 text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100 focus:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400"
                aria-label="Close Data and Model dialog"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="divide-y divide-slate-800/90 px-5 text-sm leading-relaxed">
              <section className="py-4">
                <div className="mb-1.5 flex items-center justify-between">
                  <h3 className="font-mono text-[11px] font-semibold tracking-[0.1em] text-slate-200 uppercase">
                    Historical Economic Data
                  </h3>
                  <span className="font-mono text-[10px] tracking-wider text-cyan-400 uppercase">
                    Real-World Inputs
                  </span>
                </div>
                <p className="text-xs leading-5 text-slate-300">
                  Macroeconomic conditions across the 24-month horizon are
                  sourced from Federal Reserve Economic Data (FRED), including
                  Consumer Price Index inflation (
                  <span className="font-mono text-[11px] text-slate-100">
                    CPIAUCSL
                  </span>
                  ) and Bank Prime Loan Rates (
                  <span className="font-mono text-[11px] text-slate-100">
                    DPRIME
                  </span>
                  ). These historical series drive monthly cost inflation and
                  borrowing rate pressures.
                </p>
              </section>

              <section className="py-4">
                <div className="mb-1.5 flex items-center justify-between">
                  <h3 className="font-mono text-[11px] font-semibold tracking-[0.1em] text-slate-200 uppercase">
                    Simulated Model Assumptions
                  </h3>
                  <span className="font-mono text-[10px] tracking-wider text-slate-400 uppercase">
                    Sandbox Engine
                  </span>
                </div>
                <p className="text-xs leading-5 text-slate-300">
                  Company-level metrics are generated by a deterministic
                  simulation model. Unit economics, price elasticity of demand,
                  1-month in-transit inventory lead times,
                  stockout-to-reputation feedback loops, and shock event
                  trade-offs are stylized assumptions built for executive
                  cash-flow decision training rather than financial forecasting.
                </p>
              </section>

              <section className="py-3.5">
                <p className="text-xs leading-5 text-slate-400">
                  Historical macroeconomic series and simulated business
                  outcomes are strictly separated so users can clearly
                  distinguish empirical economic regimes from sandbox mechanics.
                </p>
              </section>
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-end border-t border-slate-800 bg-[#070b14] px-5 py-3">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="cursor-pointer rounded-sm border border-slate-700 bg-slate-800/80 px-4 py-1.5 text-xs font-medium text-slate-100 transition-colors hover:border-cyan-500/60 hover:text-cyan-400 focus:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default TopBar;
