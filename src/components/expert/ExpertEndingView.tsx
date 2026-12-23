import React, { useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Home,
  RotateCcw,
  TrendingUp,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import bestPathData from '../../engine/expert/bestPath.json' with { type: 'json' };
import {
  evaluateExpertEnding,
  runMarketCafeBaseline,
} from '../../engine/expert/engine.ts';
import type { ExpertGameState } from '../../engine/expert/types.ts';
import { soundEngine } from '../../engine/soundEngine.ts';
import type { EndingRank } from '../../types/game.ts';
import { AutoFitBox } from '../game/AutoFitBox.tsx';

type EndingPanel = 'postmortem' | 'scorecard' | 'ledger';

interface ExpertEndingViewProps {
  state: ExpertGameState;
  onRewindLoop: () => void;
  onExitToTitle: () => void;
}

const RANK_STYLE: Record<EndingRank, { bg: string; border: string; glow: string }> = {
  S: {
    bg: 'from-[#F6D365] to-[#D46A28]',
    border: 'border-[#F5C16C]',
    glow: 'shadow-[0_16px_45px_rgba(212,106,40,0.45)]',
  },
  A: {
    bg: 'from-[#349468] to-[#1F5C3F]',
    border: 'border-[#8AD5AF]',
    glow: 'shadow-[0_16px_45px_rgba(47,125,87,0.4)]',
  },
  B: {
    bg: 'from-[#3C8DAD] to-[#235D75]',
    border: 'border-[#9AD0E5]',
    glow: 'shadow-[0_16px_45px_rgba(44,122,140,0.38)]',
  },
  C: {
    bg: 'from-[#C8843B] to-[#8C5427]',
    border: 'border-[#E6BE8A]',
    glow: 'shadow-[0_16px_45px_rgba(140,84,39,0.35)]',
  },
  F: {
    bg: 'from-[#C44536] to-[#7D2218]',
    border: 'border-[#E89B92]',
    glow: 'shadow-[0_16px_45px_rgba(196,69,54,0.4)]',
  },
};

const LEDGER_PAGE_SIZE = 6;
const BEST_SERIES = (bestPathData as { netWorthSeries: number[] }).netWorthSeries;

export const ExpertEndingView: React.FC<ExpertEndingViewProps> = ({
  state,
  onRewindLoop,
  onExitToTitle,
}) => {
  const [panel, setPanel] = useState<EndingPanel>('postmortem');
  const [ledgerPage, setLedgerPage] = useState(0);
  const [copied, setCopied] = useState(false);

  const marketBaseline = useMemo(() => runMarketCafeBaseline(), []);
  const summary = useMemo(
    () => evaluateExpertEnding(state, marketBaseline.netWorthSeries, BEST_SERIES),
    [state, marketBaseline.netWorthSeries],
  );
  const rankVisual = RANK_STYLE[summary.rank];

  // B11: One chart, three lines of net worth over 24 months: You, Market Cafe, Best Possible
  const chartData = useMemo(() => {
    const monthsCount = Math.max(state.history.length, 24);
    const rows = [];
    for (let i = 0; i < monthsCount; i++) {
      rows.push({
        label: `M${i + 1}`,
        you: i < state.history.length ? Math.round(state.history[i].endingNetWorth) : undefined,
        market:
          i < marketBaseline.netWorthSeries.length
            ? Math.round(marketBaseline.netWorthSeries[i])
            : undefined,
        best: i < BEST_SERIES.length ? Math.round(BEST_SERIES[i]) : undefined,
      });
    }
    return rows;
  }, [state.history, marketBaseline.netWorthSeries]);

  const totalRevenue = state.history.reduce((s, r) => s + r.totalRevenue, 0);
  const totalProfit = state.history.reduce((s, r) => s + r.netProfit, 0);
  const totalSold = state.history.reduce((s, r) => s + r.totalUnitsSold, 0);
  const totalWaste = state.history.reduce((s, r) => s + r.invoices.wasteValue, 0);
  const totalInterest = state.history.reduce((s, r) => s + r.invoices.interestBill, 0);
  const stockoutMonths = state.history.filter((r) => r.stockoutItems.length > 0).length;

  const totalLedgerPages = Math.max(1, Math.ceil(state.history.length / LEDGER_PAGE_SIZE));
  const ledgerRows = state.history.slice(
    ledgerPage * LEDGER_PAGE_SIZE,
    (ledgerPage + 1) * LEDGER_PAGE_SIZE,
  );

  const buildReportText = (): string => {
    const diffLine =
      summary.diffVsMarket >= 0
        ? `You beat the market by $${Math.round(summary.diffVsMarket).toLocaleString('en-US')}.`
        : `The market beat you by $${Math.round(Math.abs(summary.diffVsMarket)).toLocaleString('en-US')}.`;

    return [
      '====================================================================',
      `REWINOMICS: BREW 2022 — EXPERT MODE REPORT (Run #${state.runNumber})`,
      'Two years, one cafe, real history.',
      '====================================================================',
      `Outcome        : Rank ${summary.rank} — ${summary.title}`,
      `Months Survived: ${state.history.length}/24`,
      `Your Net Worth : $${Math.round(summary.finalNetWorth).toLocaleString('en-US')}`,
      `Market Cafe    : $${Math.round(summary.marketFinalNetWorth).toLocaleString('en-US')}`,
      `Best Possible  : $${Math.round(summary.bestPossibleFinalNetWorth).toLocaleString('en-US')}`,
      `Shop Valuation : $${Math.round(summary.valuation).toLocaleString('en-US')}`,
      `Comparison     : ${diffLine}`,
      `Total Revenue  : $${Math.round(totalRevenue).toLocaleString('en-US')} (${totalSold.toLocaleString('en-US')} items sold)`,
      `Cumulative P&L : $${Math.round(totalProfit).toLocaleString('en-US')}`,
      `Spoilage Waste : $${Math.round(totalWaste).toLocaleString('en-US')} | Loan Interest: $${Math.round(totalInterest).toLocaleString('en-US')}`,
      `Final Rating   : ${state.rating.toFixed(2)}★ | Parents Trust: ${state.trust} | Maya: ${state.mayaStatus}`,
      '',
      `EPILOGUE: ${summary.epilogue}`,
      `MAYA: ${summary.mayaLine}`,
      `HALE: "${summary.haleClosing}"`,
      '====================================================================',
    ].join('\n');
  };

  const handleCopy = async () => {
    soundEngine.playClick();
    try {
      await navigator.clipboard.writeText(buildReportText());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleDownload = () => {
    soundEngine.playCorrect();
    const blob = new Blob([buildReportText()], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rewinomics-expert-run${state.runNumber}-rank-${summary.rank}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="relative flex h-[100dvh] w-screen items-center justify-center overflow-hidden bg-[#F5EADC] px-3 py-2 text-[#2B1B12]">
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 18% 15%, rgba(246, 211, 101, 0.25), transparent 50%), radial-gradient(circle at 82% 85%, rgba(212, 106, 40, 0.16), transparent 50%)',
        }}
      />

      <AutoFitBox padding={10} className="relative z-10 w-[min(96vw,960px)]">
        <div className="animate-modal-pop w-full overflow-hidden rounded-3xl border-[3px] border-[#DFCBB1] bg-[#FFFBF5] shadow-[0_24px_60px_rgba(43,27,18,0.18)]">
          {/* Hero Header: Rank + Ending Narrative + Maya Epilogue */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E7D8C3] bg-[#FAF2E6] px-5 py-3.5">
            <div className="flex items-center gap-4">
              <div
                className={`flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl border-2 bg-gradient-to-br font-serif-cozy text-5xl font-extrabold text-white ${rankVisual.bg} ${rankVisual.border} ${rankVisual.glow}`}
              >
                {summary.rank}
              </div>

              <div className="max-w-xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#2B1B12] px-2.5 py-0.5 font-mono-cozy text-[10px] font-extrabold tracking-wider text-[#F5C16C] uppercase">
                    Two Years, One Cafe, Real History · Loop #{state.runNumber}
                  </span>
                  <span className="rounded-full bg-[#E6F4EC] px-2.5 py-0.5 text-[10px] font-extrabold text-[#1F5C3F]">
                    Valuation ${Math.round(summary.valuation).toLocaleString('en-US')}
                  </span>
                </div>
                <h1 className="font-serif-cozy mt-1 text-2xl font-bold text-[#2B1B12]">
                  {summary.title}
                </h1>
                <p className="mt-0.5 text-xs font-medium text-[#4A3222]">{summary.epilogue}</p>
                <p className="mt-0.5 text-xs font-bold italic text-[#8C5427]">
                  {summary.mayaLine}
                </p>
              </div>
            </div>
          </div>

          {/* 3 Tabs + Export Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFE3D3] bg-[#FFFBF5] px-5 py-2.5">
            <div className="flex items-center gap-1.5">
              {(
                [
                  { id: 'postmortem', label: '3-Line Post-Mortem', icon: TrendingUp },
                  { id: 'scorecard', label: 'Operations Scorecard', icon: BarChart3 },
                  { id: 'ledger', label: '24-Mo Ledger', icon: BookOpen },
                ] as const
              ).map((t) => {
                const Icon = t.icon;
                const active = panel === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setPanel(t.id);
                    }}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                      active
                        ? 'bg-[#2B1B12] text-white'
                        : 'bg-[#FAF2E6] text-[#634A3A] hover:bg-[#F0E2CE]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 text-[#F5C16C]" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#DFCBB1] bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#4A3222]"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-[#2F7D57]" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? 'Copied!' : 'Copy'}</span>
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#2F7D57]/40 bg-[#E6F4EC] px-2.5 py-1.5 text-[11px] font-bold text-[#1F5C3F]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export .txt</span>
              </button>
            </div>
          </div>

          {/* Fixed-Height Content Area (Zero Scrollbars!) */}
          <div className="h-[275px] px-5 py-3">
            {panel === 'postmortem' && (
              <div className="flex h-full flex-col">
                <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                  <span className="text-[#2B1B12]">
                    You: <strong className="text-[#2F7D57]">${Math.round(summary.finalNetWorth).toLocaleString('en-US')}</strong> ·
                    A typical cafe: <strong className="text-[#D46A28]">${Math.round(summary.marketFinalNetWorth).toLocaleString('en-US')}</strong> ·
                    Best possible: <strong className="text-[#2C7A8C]">${Math.round(summary.bestPossibleFinalNetWorth).toLocaleString('en-US')}</strong>
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-mono-cozy text-[11px] font-extrabold ${
                      summary.diffVsMarket >= 0
                        ? 'bg-[#E6F4EC] text-[#1F5C3F]'
                        : 'bg-[#FCE8E6] text-[#9A2B1F]'
                    }`}
                  >
                    {summary.diffVsMarket >= 0
                      ? `You beat the market by $${Math.round(summary.diffVsMarket).toLocaleString('en-US')}`
                      : `The market beat you by $${Math.round(Math.abs(summary.diffVsMarket)).toLocaleString('en-US')}`}
                  </span>
                </div>

                <div className="min-h-0 flex-1">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 6, right: 12, left: -10, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#EBDCCB" vertical={false} />
                      <XAxis
                        dataKey="label"
                        tick={{ fontSize: 10, fill: '#7A614F', fontWeight: 700 }}
                        axisLine={{ stroke: '#DFCBB1' }}
                        tickLine={false}
                      />
                      <YAxis
                        tickFormatter={(v) => `$${Math.round(Number(v) / 1000)}k`}
                        tick={{ fontSize: 10, fill: '#7A614F', fontWeight: 700 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <ReferenceLine y={0} stroke="#C44536" strokeDasharray="3 3" />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#FFFBF5',
                          borderColor: '#D8BFA0',
                          borderRadius: '12px',
                          fontSize: '12px',
                          fontWeight: 700,
                        }}
                        formatter={(value, name) => {
                          const num = typeof value === 'number' ? value : Number(value ?? 0);
                          const map: Record<string, string> = {
                            you: 'You (Your Cafe)',
                            market: 'Typical Market Cafe',
                            best: 'Best Possible (Max)',
                          };
                          return [`$${num.toLocaleString('en-US')}`, map[String(name)] ?? String(name)];
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="best"
                        stroke="#2C7A8C"
                        strokeWidth={2}
                        strokeDasharray="4 4"
                        dot={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="market"
                        stroke="#D46A28"
                        strokeWidth={2.2}
                        strokeDasharray="6 3"
                        dot={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="you"
                        stroke="#2F7D57"
                        strokeWidth={3.2}
                        dot={{ r: 2.5, fill: '#2F7D57' }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                <p className="mt-1.5 flex items-center justify-center gap-1.5 text-center text-xs font-bold italic text-[#634A3A]">
                  <Award className="h-3.5 w-3.5 text-[#D46A28]" />
                  Hale: “{summary.haleClosing}”
                </p>
              </div>
            )}

            {panel === 'scorecard' && (
              <div className="grid h-full grid-cols-2 gap-2.5 sm:grid-cols-4">
                {[
                  ['Total Revenue', `$${Math.round(totalRevenue).toLocaleString('en-US')}`, `${totalSold.toLocaleString('en-US')} items sold`],
                  ['Cumulative Net P&L', `${totalProfit >= 0 ? '+' : '-'}$${Math.abs(Math.round(totalProfit)).toLocaleString('en-US')}`, `${state.history.length}/24 months`],
                  ['Ending Cash / CD', `$${Math.round(state.cash).toLocaleString('en-US')}`, `Deposits $${Math.round(state.deposits).toLocaleString('en-US')}`],
                  ['Debt & Commitments', `$${Math.round(state.debt + state.futureCommitments).toLocaleString('en-US')}`, `Interest $${Math.round(totalInterest).toLocaleString('en-US')}`],
                  ['Customer Rating', `${state.rating.toFixed(2)}★`, `${state.haleVisiting ? 'Hale ✓' : 'Hale left'} · ${state.jakeVisiting ? 'Jake ✓' : 'Jake left'}`],
                  ['Parents Trust', `${state.trust}/100`, `Maya: ${state.mayaStatus}`],
                  ['Spoilage Waste', `$${Math.round(totalWaste).toLocaleString('en-US')}`, `${stockoutMonths} stockout month(s)`],
                  ['Real CPI Target', `$${summary.realNetWorthTarget.toLocaleString('en-US')}`, summary.beatInflation ? 'Beat inflation ✓' : 'Below CPI target'],
                ].map(([label, value, sub]) => (
                  <div
                    key={label}
                    className="flex flex-col justify-between rounded-2xl border border-[#E7D8C3] bg-[#FAF4EB] p-3"
                  >
                    <p className="text-[10px] font-extrabold tracking-wider text-[#8A6D5A] uppercase">
                      {label}
                    </p>
                    <p className="font-mono-cozy text-lg font-extrabold text-[#2B1B12]">{value}</p>
                    <p className="text-[11px] font-medium text-[#6B5140]">{sub}</p>
                  </div>
                ))}
              </div>
            )}

            {panel === 'ledger' && (
              <div className="flex h-full flex-col justify-between">
                <div className="overflow-hidden rounded-2xl border border-[#E7D8C3]">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#FAF2E6] font-mono-cozy text-[10px] uppercase text-[#7A614F]">
                      <tr>
                        <th className="px-3 py-2">Month</th>
                        <th className="px-2 py-2">Sold</th>
                        <th className="px-2 py-2">Revenue</th>
                        <th className="px-2 py-2">Waste</th>
                        <th className="px-2 py-2">Net P&amp;L</th>
                        <th className="px-2 py-2">Net Worth</th>
                        <th className="px-2 py-2">Rating</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F0E4D4] bg-white font-mono-cozy text-[11px]">
                      {ledgerRows.map((row) => (
                        <tr key={row.month} className="hover:bg-[#FFFBF5]">
                          <td className="px-3 py-1.5 font-sans font-bold text-[#2B1B12]">
                            M{row.month} · {row.dateLabel}
                          </td>
                          <td className="px-2 py-1.5">{row.totalUnitsSold}</td>
                          <td className="px-2 py-1.5">${Math.round(row.totalRevenue).toLocaleString('en-US')}</td>
                          <td className="px-2 py-1.5 text-[#8C5427]">
                            ${Math.round(row.invoices.wasteValue).toLocaleString('en-US')}
                          </td>
                          <td
                            className={`px-2 py-1.5 font-bold ${
                              row.netProfit >= 0 ? 'text-[#2F7D57]' : 'text-[#C44536]'
                            }`}
                          >
                            {row.netProfit >= 0 ? '+' : '-'}$
                            {Math.abs(Math.round(row.netProfit)).toLocaleString('en-US')}
                          </td>
                          <td className="px-2 py-1.5 font-bold">
                            ${Math.round(row.endingNetWorth).toLocaleString('en-US')}
                          </td>
                          <td className="px-2 py-1.5">{row.rating.toFixed(1)}★</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="mt-2 flex items-center justify-between text-xs font-bold text-[#6B5140]">
                  <span>
                    Page {ledgerPage + 1} of {totalLedgerPages}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={ledgerPage === 0}
                      onClick={() => setLedgerPage((p) => Math.max(0, p - 1))}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#DFCBB1] bg-white px-2.5 py-1 disabled:opacity-40"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      Prev
                    </button>
                    <button
                      type="button"
                      disabled={ledgerPage >= totalLedgerPages - 1}
                      onClick={() => setLedgerPage((p) => Math.min(totalLedgerPages - 1, p + 1))}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#DFCBB1] bg-white px-2.5 py-1 disabled:opacity-40"
                    >
                      Next
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer CTA */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E7D8C3] bg-[#FAF2E6] px-5 py-3">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onExitToTitle();
              }}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#DFCBB1] bg-white px-4 py-2 text-xs font-extrabold text-[#4A3222] hover:border-[#8C5427]"
            >
              <Home className="h-4 w-4" />
              <span>Title / Switch Mode</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playTimeLoopRewind();
                onRewindLoop();
              }}
              className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-[#D46A28] px-6 py-2.5 text-sm font-extrabold text-white shadow-lg shadow-[#D46A28]/30 transition hover:-translate-y-0.5 hover:bg-[#B8571C]"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Rewind to Jul 2021 (Loop #{state.runNumber + 1})</span>
            </button>
          </div>
        </div>
      </AutoFitBox>
    </div>
  );
};
