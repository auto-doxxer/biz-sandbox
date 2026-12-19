import React, { useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Database,
  LineChart,
  Wallet,
  X,
} from 'lucide-react';
import {
  estimateMonthlyEconomics,
  getLearnerScenario,
  getMacroMonth,
  INFLATION_TARGET_REAL_NET_WORTH,
} from '../../engine/learnerEngine.ts';
import type { LearnerGameState } from '../../types/story.ts';
import { AutoFitBox } from './AutoFitBox.tsx';

interface ShopLedgerModalProps {
  state: LearnerGameState;
  onClose: () => void;
}

const SLIDE_META = [
  { id: 0, label: 'Shop Books', icon: Wallet },
  { id: 1, label: 'Cash vs. Inflation', icon: LineChart },
  { id: 2, label: '9 FRED Indicators', icon: Database },
] as const;

/**
 * Screen 09 — Shop Ledger & Official FRED Data (Animated 3-Slide Deck — ZERO Scrollbars!).
 */
export const ShopLedgerModal: React.FC<ShopLedgerModalProps> = ({ state, onClose }) => {
  const [slide, setSlide] = useState(0);
  const [dir, setDir] = useState<'right' | 'left'>('right');

  const macro = getMacroMonth(state.month);
  const scenario = getLearnerScenario();
  const econ = estimateMonthlyEconomics(state, macro);

  const prevMap = new Map<number, number>(
    state.previousRunCashSeries.map((pt) => [pt.month, pt.cash]),
  );

  const chartData = [
    {
      label: 'Start',
      cash: 25000,
      prevCash: prevMap.size > 0 ? 25000 : undefined,
    },
    ...state.history.map((h) => ({
      label: h.dateLabel.replace(' 20', " '"),
      cash: h.endingCash,
      prevCash: prevMap.get(h.month),
    })),
  ];

  const fredEntries = Object.entries(scenario.sources);

  const goTo = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(SLIDE_META.length - 1, nextIdx));
    if (clamped === slide) return;
    setDir(clamped > slide ? 'right' : 'left');
    setSlide(clamped);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C120C]/76 p-2 sm:p-4 backdrop-blur-sm">
      <AutoFitBox padding={10} className="w-[min(96vw,880px)]">
      <div className="animate-modal-pop flex w-full flex-col overflow-hidden rounded-3xl border-2 border-[#DFCBB1] bg-[#FFFBF5] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#EADBC7] bg-[#2B1B12] px-5 py-3.5 text-white">
          <div className="flex items-center gap-3">
            <BookOpen className="h-5 w-5 text-[#E69F35]" />
            <div>
              <p className="text-[10px] font-bold tracking-widest text-[#D8C0A6] uppercase">
                Month {state.month}/24 · {macro.dateLabel} · Read-Only Snapshot
              </p>
              <h2 className="font-serif-cozy text-lg sm:text-xl font-bold">
                Rewinomics: Brew 2022 — Shop Ledger &amp; Official FRED Data
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-white/10 p-1.5 text-white transition hover:bg-white/20"
            aria-label="Close Shop Ledger"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Slide Tabs */}
        <div className="flex items-center justify-center gap-2 border-b border-[#EADBC7] bg-[#FAF3E8] px-5 py-2.5">
          {SLIDE_META.map((tab) => {
            const Icon = tab.icon;
            const active = slide === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => goTo(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                  active
                    ? 'bg-[#D46A28] text-white shadow'
                    : 'bg-white text-[#5C4435] hover:bg-[#F1E4D1]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Animated Slide Content Area — Fixed comfortable height, ZERO scrollbars */}
        <div className="h-[340px] overflow-hidden p-5">
          {slide === 0 && (
            <div
              key="slide-0"
              className={`grid h-full grid-cols-1 gap-3.5 sm:grid-cols-2 ${
                dir === 'right' ? 'animate-slide-right' : 'animate-slide-left'
              }`}
            >
              <div className="flex flex-col justify-between rounded-2xl border border-[#DFCBB1] bg-[#FAF3E8] p-4">
                <p className="text-[11px] font-bold tracking-wider text-[#7A614F] uppercase">
                  Cash &amp; Bank Deposits
                </p>
                <p className="font-mono-cozy text-3xl font-bold text-[#2F7D57]">
                  ${state.cash.toLocaleString()}
                </p>
                <p className="text-xs text-[#6B5140]">
                  12m CD Deposits:{' '}
                  <strong className="font-mono-cozy">${state.deposits.toLocaleString()}</strong> ·
                  Net Worth:{' '}
                  <strong className="font-mono-cozy">
                    ${(state.cash + state.deposits - state.debt).toLocaleString()}
                  </strong>
                </p>
              </div>

              <div className="flex flex-col justify-between rounded-2xl border border-[#DFCBB1] bg-[#FAF3E8] p-4">
                <p className="text-[11px] font-bold tracking-wider text-[#7A614F] uppercase">
                  Chalkboard Menu Prices
                </p>
                <div className="space-y-1.5 font-mono-cozy text-sm text-[#2B1B12]">
                  <div className="flex justify-between">
                    <span>House Latte</span>
                    <strong>${state.menuPrices.latte.toFixed(2)}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Drip Coffee</span>
                    <strong>${state.menuPrices.drip.toFixed(2)}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Bakery Muffin</span>
                    <strong>${state.menuPrices.muffin.toFixed(2)}</strong>
                  </div>
                </div>
              </div>

              <div className="flex flex-col justify-between rounded-2xl border border-[#DFCBB1] bg-[#FAF3E8] p-4">
                <p className="text-[11px] font-bold tracking-wider text-[#7A614F] uppercase">
                  Monthly Run-Rate ({macro.dateLabel})
                </p>
                <div className="space-y-1 font-mono-cozy text-sm text-[#2B1B12]">
                  <div className="flex justify-between">
                    <span>Est. Revenue</span>
                    <strong className="text-[#2F7D57]">${econ.revenue.toLocaleString()}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Est. Costs</span>
                    <strong className="text-[#A93226]">${econ.totalCosts.toLocaleString()}</strong>
                  </div>
                  <div className="flex justify-between border-t border-[#E2D0B8] pt-1">
                    <span>Est. Net Profit</span>
                    <strong>
                      {econ.operatingProfit >= 0 ? '+' : '-'}$
                      {Math.abs(econ.operatingProfit).toLocaleString()}
                    </strong>
                  </div>
                </div>
              </div>

              <div className="flex flex-col justify-between rounded-2xl border border-[#DFCBB1] bg-[#FAF3E8] p-4">
                <p className="text-[11px] font-bold tracking-wider text-[#7A614F] uppercase">
                  Debt, Loan Terms &amp; Team
                </p>
                <p className="font-mono-cozy text-3xl font-bold text-[#2B1B12]">
                  ${state.debt.toLocaleString()}
                </p>
                <p className="text-xs text-[#6B5140]">
                  Loan:{' '}
                  <strong className="capitalize">
                    {state.loanType === 'none'
                      ? 'None'
                      : state.loanType === 'variable'
                        ? `Variable (${(macro.primeRate + 2.75).toFixed(2)}%)`
                        : 'Fixed (7.50%)'}
                  </strong>{' '}
                  · Staff: <strong>{state.staffCount} baristas</strong>
                </p>
              </div>
            </div>
          )}

          {slide === 1 && (
            <div
              key="slide-1"
              className={`flex h-full flex-col rounded-2xl border border-[#DFCBB1] bg-white p-4 shadow-sm ${
                dir === 'right' ? 'animate-slide-right' : 'animate-slide-left'
              }`}
            >
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-extrabold text-[#2B1B12]">
                    Cash Trajectory vs. Inflation Target ($28,083)
                  </h3>
                  <p className="text-[11px] text-[#7A614F]">
                    Net Worth must finish above $28,083 to preserve real purchasing power (+12.33% CPI).
                  </p>
                </div>
                {prevMap.size > 0 && (
                  <span className="rounded-full bg-[#F5E9D9] px-2.5 py-0.5 text-[10px] font-bold text-[#7D4A21]">
                    Dashed grey = Previous Loop
                  </span>
                )}
              </div>

              <div className="flex-1 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 8, right: 16, left: 2, bottom: 0 }}>
                    <defs>
                      <linearGradient id="cashFillCozy" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#2F7D57" stopOpacity={0.32} />
                        <stop offset="95%" stopColor="#2F7D57" stopOpacity={0.04} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EFE4D6" />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#7A614F' }} />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#7A614F' }}
                      tickFormatter={(v: number) => `$${Math.round(v / 1000)}k`}
                    />
                    <Tooltip
                      formatter={(val) => [`$${Number(val).toLocaleString()}`, '']}
                      contentStyle={{
                        backgroundColor: '#FFFBF5',
                        borderColor: '#DFCBB1',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                    />
                    <ReferenceLine
                      y={INFLATION_TARGET_REAL_NET_WORTH}
                      stroke="#D46A28"
                      strokeDasharray="6 4"
                      label={{
                        value: 'Inflation Target $28,083',
                        position: 'insideTopRight',
                        fill: '#B65418',
                        fontSize: 11,
                        fontWeight: 700,
                      }}
                    />
                    {prevMap.size > 0 && (
                      <Area
                        type="monotone"
                        dataKey="prevCash"
                        name="Previous Loop Cash"
                        stroke="#9E8B7A"
                        strokeDasharray="4 4"
                        strokeWidth={2}
                        fill="none"
                      />
                    )}
                    <Area
                      type="monotone"
                      dataKey="cash"
                      name="Current Cash"
                      stroke="#2F7D57"
                      strokeWidth={2.5}
                      fill="url(#cashFillCozy)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {slide === 2 && (
            <div
              key="slide-2"
              className={`flex h-full flex-col justify-between rounded-2xl border border-[#DFCBB1] bg-[#FAF3E8] p-4 ${
                dir === 'right' ? 'animate-slide-right' : 'animate-slide-left'
              }`}
            >
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-xl bg-white p-2.5 text-xs">
                  <span className="font-bold text-[#7A614F]">CPI Index (CPIAUCSL)</span>
                  <p className="font-mono-cozy mt-0.5 text-sm font-bold text-[#2B1B12]">
                    {macro.cpiIndex.toFixed(2)} ({macro.inflationYoY.toFixed(1)}% YoY)
                  </p>
                </div>
                <div className="rounded-xl bg-white p-2.5 text-xs">
                  <span className="font-bold text-[#7A614F]">Arabica Coffee</span>
                  <p className="font-mono-cozy mt-0.5 text-sm font-bold text-[#2B1B12]">
                    ${(macro.arabicaCentsPerLb / 100).toFixed(2)}/lb ({macro.arabicaChangeMoM >= 0 ? '+' : ''}
                    {macro.arabicaChangeMoM.toFixed(1)}%)
                  </p>
                </div>
                <div className="rounded-xl bg-white p-2.5 text-xs">
                  <span className="font-bold text-[#7A614F]">Bank Prime Rate</span>
                  <p className="font-mono-cozy mt-0.5 text-sm font-bold text-[#2B1B12]">
                    {macro.primeRate.toFixed(2)}% p.a.
                  </p>
                </div>
                <div className="rounded-xl bg-white p-2.5 text-xs">
                  <span className="font-bold text-[#7A614F]">Unemployment</span>
                  <p className="font-mono-cozy mt-0.5 text-sm font-bold text-[#2B1B12]">
                    {macro.unemploymentRate.toFixed(1)}%
                  </p>
                </div>
                <div className="rounded-xl bg-white p-2.5 text-xs">
                  <span className="font-bold text-[#7A614F]">Consumer Sentiment</span>
                  <p className="font-mono-cozy mt-0.5 text-sm font-bold text-[#2B1B12]">
                    {macro.consumerSentiment.toFixed(1)}
                  </p>
                </div>
                <div className="rounded-xl bg-white p-2.5 text-xs">
                  <span className="font-bold text-[#7A614F]">12m National CD</span>
                  <p className="font-mono-cozy mt-0.5 text-sm font-bold text-[#2B1B12]">
                    {macro.cdRate12mNational.toFixed(2)}% p.a.
                  </p>
                </div>
                <div className="rounded-xl bg-white p-2.5 text-xs">
                  <span className="font-bold text-[#7A614F]">Food Away from Home</span>
                  <p className="font-mono-cozy mt-0.5 text-sm font-bold text-[#2B1B12]">
                    {macro.foodAwayFromHomeCpiMoM >= 0 ? '+' : ''}
                    {macro.foodAwayFromHomeCpiMoM.toFixed(2)}% MoM
                  </p>
                </div>
                <div className="rounded-xl bg-white p-2.5 text-xs">
                  <span className="font-bold text-[#7A614F]">Dairy CPI MoM</span>
                  <p className="font-mono-cozy mt-0.5 text-sm font-bold text-[#2B1B12]">
                    {macro.dairyCpiMoM >= 0 ? '+' : ''}
                    {macro.dairyCpiMoM.toFixed(2)}%
                  </p>
                </div>
                <div className="rounded-xl bg-white p-2.5 text-xs">
                  <span className="font-bold text-[#7A614F]">Real GDP QoQ Ann.</span>
                  <p className="font-mono-cozy mt-0.5 text-sm font-bold text-[#2B1B12]">
                    {macro.realGdpGrowthQoQAnnualized >= 0 ? '+' : ''}
                    {macro.realGdpGrowthQoQAnnualized.toFixed(1)}%
                  </p>
                </div>
              </div>

              {fredEntries.length > 0 && (
                <p className="text-[10px] leading-snug text-[#7A614F]">
                  Series: {fredEntries.map(([k]) => k).join(', ')} · Source: Federal Reserve Bank
                  of St. Louis (FRED), Jul 2021 – Jun 2023.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Slide Navigation Footer */}
        <div className="flex items-center justify-between border-t border-[#EADBC7] bg-[#FAF3E8] px-5 py-3">
          <button
            type="button"
            disabled={slide === 0}
            onClick={() => goTo(slide - 1)}
            className="inline-flex items-center gap-1 rounded-xl border border-[#DFCBB1] bg-white px-3.5 py-1.5 text-xs font-bold text-[#5C4435] transition hover:bg-[#F1E4D1] disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Prev Slide</span>
          </button>

          <div className="flex items-center gap-2">
            {SLIDE_META.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => goTo(s.id)}
                aria-label={`Go to ${s.label}`}
                className={`h-2 rounded-full transition-all ${
                  slide === s.id ? 'w-7 bg-[#D46A28]' : 'w-2 bg-[#D3BEA4]'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            disabled={slide === SLIDE_META.length - 1}
            onClick={() => goTo(slide + 1)}
            className="inline-flex items-center gap-1 rounded-xl bg-[#2B1B12] px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-[#472D1E] disabled:opacity-40"
          >
            <span>Next Slide</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
      </AutoFitBox>
    </div>
  );
};
