import React, { useEffect, useState } from 'react';
import { HelpCircle, MessageCircleQuestion, Tv } from 'lucide-react';
import { soundEngine } from '../../engine/soundEngine.ts';
import type { MacroMonth } from '../../types/game.ts';
import { AutoFitBox } from './AutoFitBox.tsx';

interface MonthTransitionOverlayProps {
  month: number;
  runNumber?: number;
  title: string;
  tvHeadline: string;
  macro: MacroMonth;
  isRandomEvent?: boolean;
  /** 'full' = date stamp + TV briefing + dock; 'date-only' = M1 / Loop intro stamp only; 'tv-only' = M1 Hale turns up TV */
  mode?: 'full' | 'date-only' | 'tv-only';
  onAskTerm: (termId: string) => void;
  onComplete: () => void;
}

type TransitionStage = 'month-card' | 'tv-briefing' | 'tv-docking';

const FULL_MONTH_NAMES: Record<string, string> = {
  Jan: 'JANUARY',
  Feb: 'FEBRUARY',
  Mar: 'MARCH',
  Apr: 'APRIL',
  May: 'MAY',
  Jun: 'JUNE',
  Jul: 'JULY',
  Aug: 'AUGUST',
  Sep: 'SEPTEMBER',
  Oct: 'OCTOBER',
  Nov: 'NOVEMBER',
  Dec: 'DECEMBER',
};

function formatFullMonthYear(dateLabel: string): string {
  const [m, y] = dateLabel.split(' ');
  return `${FULL_MONTH_NAMES[m] ?? m.toUpperCase()} ${y ?? ''}`.trim();
}

/**
 * Papers, Please-inspired monthly transition & Morning Café TV Briefing:
 * - Months 2–24 ('full'): Dark date stamp -> Morning Café TV -> flies smoothly into Wall TV
 * - Month 1 start ('date-only'): Dark date stamp -> straight into Maya's opening scene
 * - Month 1 Hale cue ('tv-only'): Morning Café TV pops up when Hale says "And turn up the TV"
 * - Clicking any underlined technical term immediately closes the TV & triggers live Boss -> Hale Q&A!
 */
export const MonthTransitionOverlay: React.FC<MonthTransitionOverlayProps> = ({
  month,
  runNumber = 1,
  title,
  tvHeadline,
  macro,
  isRandomEvent,
  mode = 'full',
  onAskTerm,
  onComplete,
}) => {
  const [stage, setStage] = useState<TransitionStage>(
    mode === 'tv-only' ? 'tv-briefing' : 'month-card',
  );

  useEffect(() => {
    if (stage === 'month-card') {
      soundEngine.playMonthStamp();
    } else if (stage === 'tv-briefing') {
      soundEngine.playTvOn();
    } else if (stage === 'tv-docking') {
      soundEngine.playTvDock();
    }
  }, [stage]);

  useEffect(() => {
    if (stage !== 'month-card') return;
    const timer = window.setTimeout(() => {
      if (mode === 'date-only') {
        onComplete();
      } else {
        setStage('tv-briefing');
      }
    }, 1250);
    return () => window.clearTimeout(timer);
  }, [stage, mode, onComplete]);

  useEffect(() => {
    if (stage !== 'tv-docking') return;
    const timer = window.setTimeout(() => {
      onComplete();
    }, 520);
    return () => window.clearTimeout(timer);
  }, [stage, onComplete]);

  const fullMonthYear = formatFullMonthYear(macro.dateLabel);

  const indicators = [
    {
      termId: 'arabica',
      label: 'Arabica',
      value: `$${(macro.arabicaCentsPerLb / 100).toFixed(2)}/lb`,
      delta: `${macro.arabicaChangeMoM >= 0 ? '+' : ''}${macro.arabicaChangeMoM.toFixed(1)}% MoM`,
    },
    {
      termId: 'inflation',
      label: 'Inflation (CPI)',
      value: `${macro.inflationYoY.toFixed(1)}% YoY`,
      delta: `${macro.inflationMoM >= 0 ? '+' : ''}${macro.inflationMoM.toFixed(2)}% MoM`,
    },
    {
      termId: 'primeRate',
      label: 'Prime Rate',
      value: `${macro.primeRate.toFixed(2)}%`,
      delta: 'Bank baseline',
    },
    {
      termId: 'unemployment',
      label: 'Unemployment',
      value: `${macro.unemploymentRate.toFixed(1)}%`,
      delta: 'US labor',
    },
    {
      termId: 'sentiment',
      label: 'Sentiment',
      value: `${macro.consumerSentiment.toFixed(1)}`,
      delta: 'UMich index',
    },
    {
      termId: 'cdRate',
      label: '12m CD',
      value: `${macro.cdRate12mNational.toFixed(2)}%`,
      delta: 'National rate',
    },
  ];

  const isLoopWake = month === 1 && runNumber > 1 && mode === 'date-only';

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 transition-colors duration-500 ${
        stage === 'month-card'
          ? 'bg-[#120B07]/96'
          : stage === 'tv-briefing'
            ? 'bg-[#120B07]/82 backdrop-blur-[3px]'
            : 'bg-[#120B07]/0 pointer-events-none'
      }`}
    >
      {/* Stage 1: Papers, Please-inspired Month/Year Date Stamp */}
      {stage === 'month-card' && (
        <button
          type="button"
          onClick={() => (mode === 'date-only' ? onComplete() : setStage('tv-briefing'))}
          className="group flex flex-col items-center text-center focus:outline-none"
        >
          <p className="font-mono-cozy text-xs font-bold tracking-[0.28em] text-[#E69F35] uppercase">
            {isLoopWake
              ? `TIME LOOP REWIND · RUN #${runNumber} · 6:45 AM`
              : `REWINOMICS: BREW 2022 · MONTH ${String(month).padStart(2, '0')} OF 24`}
          </p>
          <div className="my-3 h-[2px] w-24 bg-[#D46A28]/70" />
          <h1 className="animate-month-stamp font-serif-cozy text-4xl sm:text-6xl font-bold text-[#FFFBF5]">
            {fullMonthYear}
          </h1>
          <p className="mt-3 font-serif-cozy text-lg sm:text-xl italic text-[#DEC9AD]">
            “{title}”
          </p>
          <div className="mt-6 w-56 overflow-hidden rounded-full bg-[#3A261B] p-0.5">
            <div
              className="h-1.5 rounded-full bg-[#E69F35] transition-all duration-700"
              style={{ width: `${(month / 24) * 100}%` }}
            />
          </div>
          <p className="mt-4 text-[11px] font-medium text-[#9A806E] group-hover:text-[#F5C16C]">
            {mode === 'date-only'
              ? 'Opening Rewinomics: Brew 2022... (click to continue)'
              : 'Tuning in to Morning Café TV... (click to continue)'}
          </p>
        </button>
      )}

      {/* Stage 2 & 3: Morning Café TV Broadcast -> Flies into the Wall TV */}
      {(stage === 'tv-briefing' || stage === 'tv-docking') && (
        <AutoFitBox padding={10} className="w-[min(96vw,680px)]">
        <div
          className={`w-full overflow-hidden rounded-3xl border-[4px] border-[#4A3222] bg-[#FFFBF5] shadow-[0_28px_70px_rgba(0,0,0,0.55)] ${
            stage === 'tv-docking' ? 'animate-tv-dock' : 'animate-modal-pop'
          }`}
        >
          {/* Retro TV Top Bar */}
          <div className="flex items-center justify-between bg-[#182E34] px-5 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-[#C44536] px-2 py-0.5 text-[11px] font-extrabold tracking-wider">
                <Tv className="h-3.5 w-3.5" />
                MORNING CAFÉ TV
              </span>
              <span className="font-mono-cozy text-xs font-bold text-[#F5C16C]">
                {fullMonthYear} · Month {month}/24
              </span>
            </div>
            {isRandomEvent && (
              <span className="rounded-full bg-[#C44536]/90 px-2.5 py-0.5 text-[10px] font-extrabold tracking-wider text-white">
                BREAKING ALERT
              </span>
            )}
          </div>

          {/* Headline */}
          <div className="bg-[#112227] px-5 py-3.5 text-[#F2FAFB]">
            <p className="text-[10px] font-extrabold tracking-widest text-[#9FD6DF] uppercase">
              Today’s Economic Headline · Official FRED Feed
            </p>
            <h2 className="font-serif-cozy mt-1 text-lg sm:text-xl font-bold leading-snug">
              “{tvHeadline}”
            </h2>
          </div>

          {/* 6 Clickable FRED Indicators -> Ask Hale out loud in VN dialogue */}
          <div className="grid grid-cols-3 gap-2.5 bg-[#FAF3E8] p-4">
            {indicators.map((ind) => (
              <button
                key={ind.termId}
                type="button"
                onMouseEnter={() => soundEngine.playHover()}
                onClick={() => {
                  soundEngine.playClick();
                  onAskTerm(ind.termId);
                }}
                className="group rounded-xl border-2 border-[#E3D1B9] bg-white px-3 py-2.5 text-left transition duration-200 hover:-translate-y-0.5 hover:border-[#D46A28] hover:shadow-md"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-bold text-[#2B1B12] underline decoration-[#D46A28] decoration-dotted underline-offset-2 group-hover:text-[#B85418]">
                    {ind.label}
                  </span>
                  <HelpCircle className="h-3 w-3 shrink-0 text-[#D46A28]" />
                </div>
                <p className="font-mono-cozy mt-0.5 text-sm font-bold text-[#2B1B12]">
                  {ind.value}
                </p>
                <div className="flex items-center justify-between">
                  <p className="text-[10px] font-medium text-[#7A614F]">{ind.delta}</p>
                  <span className="text-[9px] font-extrabold text-[#D46A28] opacity-0 group-hover:opacity-100">
                    Ask ▸
                  </span>
                </div>
              </button>
            ))}
          </div>

          {/* Action Footer */}
          <div className="flex items-center justify-between gap-3 border-t border-[#EADBC7] bg-[#FFFBF5] px-5 py-3">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#7A614F]">
              <MessageCircleQuestion className="h-3.5 w-3.5 shrink-0 text-[#D46A28]" />
              <span>Tap any term to ask Hale right at the counter — always free!</span>
            </p>
            <button
              type="button"
              onMouseEnter={() => soundEngine.playHover()}
              onClick={() => setStage('tv-docking')}
              className="shrink-0 rounded-xl bg-[#D46A28] px-5 py-2.5 text-xs sm:text-sm font-extrabold text-white shadow-md transition hover:bg-[#B8571C]"
            >
              {mode === 'tv-only' ? 'Back to Counter ▸' : 'Open the Shop ▸'}
            </button>
          </div>
        </div>
        </AutoFitBox>
      )}
    </div>
  );
};
