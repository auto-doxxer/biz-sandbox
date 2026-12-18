import React, { useEffect, useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Sparkles,
  Users,
  XCircle,
} from 'lucide-react';
import {
  computeShopValuation,
  evaluateLearnerEnding,
} from '../../engine/learnerEngine.ts';
import { soundEngine } from '../../engine/soundEngine.ts';
import type { LearnerGameState } from '../../types/story.ts';
import { AutoFitBox } from './AutoFitBox.tsx';
import { CharacterAvatar } from './CharacterPortraits.tsx';

interface EndingViewProps {
  state: LearnerGameState;
  onOpenLedger: () => void;
  onStartNextLoop: () => void;
}

type StatTab = 'epilogue' | 'valuation' | 'postmortem' | 'advisors';

const ITEMS_PER_PAGE = 3;

/**
 * Screen 10 — Giant Rank S–F Ending Screen with 4 toggleable stat buttons
 * and animated slide pagination for Post-Mortem (ZERO Scrollbars!).
 */
export const EndingView: React.FC<EndingViewProps> = ({
  state,
  onOpenLedger,
  onStartNextLoop,
}) => {
  const [activeTab, setActiveTab] = useState<StatTab>('epilogue');
  const [pmPage, setPmPage] = useState(0);
  const [pmDir, setPmDir] = useState<'right' | 'left'>('right');

  const ending = state.ending ?? evaluateLearnerEnding(state);
  const val = computeShopValuation(state);

  useEffect(() => {
    soundEngine.playEnding(ending.passed);
  }, [ending.passed]);

  const rankColors: Record<string, string> = {
    S: 'from-[#E69F35] to-[#D46A28] text-white border-[#F8D08B]',
    A: 'from-[#2F7D57] to-[#1F5C3F] text-white border-[#8FD4B0]',
    B: 'from-[#2C7A8C] to-[#1D5563] text-white border-[#95D3E0]',
    C: 'from-[#7A614F] to-[#574234] text-white border-[#D6C2AF]',
    F: 'from-[#C44536] to-[#8C281D] text-white border-[#F2A69D]',
  };

  const haleAccuracy =
    state.haleFollowedCount > 0
      ? Math.round((state.haleFollowedRightCount / state.haleFollowedCount) * 100)
      : null;

  const jakeAccuracy =
    state.jakeFollowedCount > 0
      ? Math.round((state.jakeFollowedRightCount / state.jakeFollowedCount) * 100)
      : null;

  const totalPmPages = Math.max(1, Math.ceil(state.decisionLog.length / ITEMS_PER_PAGE));
  const pagedDecisions = state.decisionLog.slice(
    pmPage * ITEMS_PER_PAGE,
    pmPage * ITEMS_PER_PAGE + ITEMS_PER_PAGE,
  );

  const goPmPage = (next: number) => {
    const clamped = Math.max(0, Math.min(totalPmPages - 1, next));
    if (clamped === pmPage) return;
    setPmDir(clamped > pmPage ? 'right' : 'left');
    setPmPage(clamped);
  };

  return (
    <div className="flex h-[100dvh] w-screen items-center justify-center overflow-hidden bg-[#F6EFE4] px-3 py-2 sm:px-4 sm:py-3 text-[#2B1B12]">
      <AutoFitBox padding={10} className="w-[min(96vw,880px)]">
      <div className="animate-modal-pop flex w-full flex-col overflow-hidden rounded-3xl border-2 border-[#DFCBB1] bg-[#FFFBF5] shadow-[0_24px_60px_rgba(43,27,18,0.14)]">
        {/* Giant Rank Emblem Hero */}
        <div className="flex flex-col items-center border-b border-[#EADBC7] bg-gradient-to-b from-[#FAF3E8] to-[#FFFBF5] px-6 py-4 text-center">
          <span className="rounded-full border border-[#DFCBB1] bg-white px-3 py-0.5 text-[10px] font-extrabold tracking-widest text-[#8C5B34] uppercase">
            Run #{state.runNumber} Complete ·{' '}
            {ending.passed ? '24-Month Survival Passed' : `Ended at Month ${state.month}`}
          </span>

          <div className="mt-2.5 flex flex-col items-center gap-3 sm:flex-row sm:text-left">
            <div
              className={`flex h-28 w-28 shrink-0 items-center justify-center rounded-[28px] border-[4px] bg-gradient-to-br shadow-xl ${
                rankColors[ending.rank] ?? rankColors.C
              }`}
            >
              <span className="font-serif-cozy text-[82px] leading-none font-bold drop-shadow">
                {ending.rank}
              </span>
            </div>

            <div>
              <h1 className="font-serif-cozy text-2xl sm:text-3xl font-bold text-[#2B1B12]">
                {ending.title}
              </h1>
              <p className="mt-1 max-w-xl text-xs sm:text-sm font-medium text-[#5C4435]">
                “{ending.quote}”
              </p>

              {/* Quiet supporting summary strip */}
              <div className="mt-2.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] font-semibold text-[#7A614F] sm:justify-start">
                <span>
                  Net Worth:{' '}
                  <strong className="font-mono-cozy text-[#2B1B12]">
                    ${val.netWorth.toLocaleString()}
                  </strong>
                </span>
                <span>·</span>
                <span>
                  Shop Value:{' '}
                  <strong className="font-mono-cozy text-[#2B1B12]">
                    ${val.shopValue.toLocaleString()}
                  </strong>
                </span>
                <span>·</span>
                <span>
                  Decision Quality:{' '}
                  <strong className="font-mono-cozy text-[#2B1B12]">
                    {val.decisionQualityPct}%
                  </strong>
                </span>
                <span>·</span>
                <span className={val.beatInflation ? 'text-[#2F7D57]' : 'text-[#C44536]'}>
                  {val.beatInflation ? 'Beat $28,083 Target ✓' : 'Below $28,083 Target'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 4 Toggleable Stat Buttons + Animated Slide Panel (ZERO Scrollbars!) */}
        <div className="p-5">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <button
              type="button"
              onClick={() => setActiveTab('epilogue')}
              className={`flex items-center justify-center gap-1.5 rounded-2xl border-2 px-3 py-2.5 text-xs font-bold transition ${
                activeTab === 'epilogue'
                  ? 'border-[#D46A28] bg-[#FDF3E8] text-[#9E4511]'
                  : 'border-[#E2D0B8] bg-white text-[#5C4435] hover:border-[#C29F7B]'
              }`}
            >
              <CalendarClock className="h-4 w-4 shrink-0" />
              <span>Epilogue: June 2024</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('valuation')}
              className={`flex items-center justify-center gap-1.5 rounded-2xl border-2 px-3 py-2.5 text-xs font-bold transition ${
                activeTab === 'valuation'
                  ? 'border-[#D46A28] bg-[#FDF3E8] text-[#9E4511]'
                  : 'border-[#E2D0B8] bg-white text-[#5C4435] hover:border-[#C29F7B]'
              }`}
            >
              <BarChart3 className="h-4 w-4 shrink-0" />
              <span>Shop &amp; Inflation</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('postmortem')}
              className={`flex items-center justify-center gap-1.5 rounded-2xl border-2 px-3 py-2.5 text-xs font-bold transition ${
                activeTab === 'postmortem'
                  ? 'border-[#D46A28] bg-[#FDF3E8] text-[#9E4511]'
                  : 'border-[#E2D0B8] bg-white text-[#5C4435] hover:border-[#C29F7B]'
              }`}
            >
              <Award className="h-4 w-4 shrink-0" />
              <span>Post-Mortem</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('advisors')}
              className={`flex items-center justify-center gap-1.5 rounded-2xl border-2 px-3 py-2.5 text-xs font-bold transition ${
                activeTab === 'advisors'
                  ? 'border-[#D46A28] bg-[#FDF3E8] text-[#9E4511]'
                  : 'border-[#E2D0B8] bg-white text-[#5C4435] hover:border-[#C29F7B]'
              }`}
            >
              <Users className="h-4 w-4 shrink-0" />
              <span>Advisor Accuracy</span>
            </button>
          </div>

          {/* Fixed-height Animated Detail Stage */}
          <div className="mt-3.5 h-[196px] overflow-hidden rounded-2xl border border-[#DFCBB1] bg-[#FAF3E8] p-4">
            {activeTab === 'epilogue' && (
              <div key="tab-epilogue" className="animate-slide-right flex h-full flex-col justify-between">
                <div>
                  <p className="text-[11px] font-extrabold tracking-wider text-[#A66B3C] uppercase">
                    One Year Later · June 2024
                  </p>
                  <p className="font-serif-cozy mt-1.5 text-base sm:text-lg leading-snug text-[#2B1B12]">
                    {ending.epilogue2024}
                  </p>
                </div>
                <div className="rounded-xl border border-[#E2D0B8] bg-white px-3.5 py-2.5 text-xs sm:text-sm text-[#4A3527]">
                  <strong className="text-[#2F7D57]">Key Takeaway: </strong>
                  {ending.takeaway}
                </div>
              </div>
            )}

            {activeTab === 'valuation' && (
              <div key="tab-val" className="animate-slide-right grid h-full grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex flex-col justify-between rounded-xl bg-white p-4">
                  <p className="text-[11px] font-bold text-[#7A614F] uppercase">
                    Real Purchasing Power Test
                  </p>
                  <p className="font-mono-cozy text-2xl font-bold text-[#2B1B12]">
                    ${val.netWorth.toLocaleString()} vs $28,083
                  </p>
                  <p className="text-xs text-[#6B5140]">
                    Passive 12-Month CD Benchmark:{' '}
                    <strong>${val.cdBenchmarkValue.toLocaleString()}</strong>
                  </p>
                </div>

                <div className="flex flex-col justify-between rounded-xl bg-white p-4">
                  <p className="text-[11px] font-bold text-[#7A614F] uppercase">
                    Final Shop Valuation (vs $95,500)
                  </p>
                  <p className="font-mono-cozy text-2xl font-bold text-[#2F7D57]">
                    ${val.shopValue.toLocaleString()}
                  </p>
                  <p className="text-[11px] leading-snug text-[#6B5140]">
                    12m Profit × 2.5 (${val.earningPowerValue.toLocaleString()}) + Net Worth −
                    Commitments (${val.futureCommitments.toLocaleString()})
                  </p>
                </div>
              </div>
            )}

            {activeTab === 'postmortem' && (
              <div key={`pm-${pmPage}`} className="flex h-full flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-extrabold tracking-wider text-[#A66B3C] uppercase">
                      Decision Audit ({state.decisionLog.length} Calls)
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F4EC] px-2 py-0.5 text-[10px] font-bold text-[#1F5C3F]">
                      <Sparkles className="h-3 w-3" />
                      {state.conceptsMastered.length} Concepts Mastered
                    </span>
                  </div>

                  {totalPmPages > 1 && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={pmPage === 0}
                        onClick={() => goPmPage(pmPage - 1)}
                        className="rounded-lg border border-[#DFCBB1] bg-white p-1 text-[#5C4435] hover:bg-[#F1E4D1] disabled:opacity-35"
                        aria-label="Previous decisions slide"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                      </button>
                      <span className="font-mono-cozy text-[10px] font-bold text-[#7A614F]">
                        {pmPage + 1}/{totalPmPages}
                      </span>
                      <button
                        type="button"
                        disabled={pmPage === totalPmPages - 1}
                        onClick={() => goPmPage(pmPage + 1)}
                        className="rounded-lg border border-[#DFCBB1] bg-white p-1 text-[#5C4435] hover:bg-[#F1E4D1] disabled:opacity-35"
                        aria-label="Next decisions slide"
                      >
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                <div
                  className={`mt-2 space-y-1.5 ${
                    pmDir === 'right' ? 'animate-slide-right' : 'animate-slide-left'
                  }`}
                >
                  {pagedDecisions.map((d) => (
                    <div
                      key={`${d.month}-${d.choiceTitle}`}
                      className="flex items-start gap-2 rounded-xl bg-white px-3 py-2 text-[11px]"
                    >
                      {d.quality === 'trap' ? (
                        <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C44536]" />
                      ) : (
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2F7D57]" />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-bold text-[#2B1B12]">
                          M{d.month} ({d.label}) · {d.choiceTitle}
                        </p>
                        <p className="truncate text-[#6B5140]">{d.note}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'advisors' && (
              <div key="tab-adv" className="animate-slide-right grid h-full grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex items-center gap-3.5 rounded-xl bg-white p-4">
                  <CharacterAvatar character="hale" size={64} />
                  <div className="text-xs">
                    <p className="font-serif-cozy text-base font-bold text-[#5A3820]">Hale</p>
                    <p className="mt-0.5 text-[#6B5140]">
                      Followed: <strong>{state.haleFollowedCount}</strong> times · Accuracy:{' '}
                      <strong>{haleAccuracy !== null ? `${haleAccuracy}%` : '—'}</strong>
                    </p>
                    <p className="mt-0.5 text-[#7A614F]">
                      Final Advice Fee: <strong>${state.halePrice}</strong>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3.5 rounded-xl bg-white p-4">
                  <CharacterAvatar character="jake" size={64} />
                  <div className="text-xs">
                    <p className="font-serif-cozy text-base font-bold text-[#A84E17]">Jake</p>
                    <p className="mt-0.5 text-[#6B5140]">
                      Followed: <strong>{state.jakeFollowedCount}</strong> times · Accuracy:{' '}
                      <strong>{jakeAccuracy !== null ? `${jakeAccuracy}%` : '—'}</strong>
                    </p>
                    <p className="mt-0.5 text-[#7A614F]">
                      Paid Hot Takes: <strong>{state.paidJakeCount}</strong> ($
                      {state.paidJakeCount * 50})
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Primary Actions */}
          <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={onOpenLedger}
              className="flex flex-1 items-center justify-center gap-2 rounded-2xl border-2 border-[#DFCBB1] bg-white px-5 py-3 text-xs sm:text-sm font-bold text-[#2B1B12] transition hover:border-[#6B442A] hover:bg-[#FAF3E8]"
            >
              <BookOpen className="h-4 w-4 text-[#D46A28]" />
              <span>Open 24-Month FRED Ledger</span>
            </button>

            <button
              type="button"
              onMouseEnter={() => soundEngine.playHover()}
              onClick={() => {
                soundEngine.playTimeLoopRewind();
                onStartNextLoop();
              }}
              className="flex flex-[1.4] items-center justify-center gap-2 rounded-2xl bg-[#D46A28] px-6 py-3 text-xs sm:text-sm font-extrabold text-white shadow-lg shadow-[#D46A28]/25 transition hover:-translate-y-0.5 hover:bg-[#BA591D]"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Enter Time Loop · July 1, 2021 (Run #{state.runNumber + 1})</span>
            </button>
          </div>
        </div>
      </div>
      </AutoFitBox>
    </div>
  );
};
