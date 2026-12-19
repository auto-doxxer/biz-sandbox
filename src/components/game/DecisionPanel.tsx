import React from 'react';
import { AlertTriangle, ArrowRight, Sparkles, Tv } from 'lucide-react';
import { soundEngine } from '../../engine/soundEngine.ts';
import type { MonthScript, StoryChoice } from '../../types/story.ts';
import { AutoFitBox } from './AutoFitBox.tsx';

interface DecisionPanelProps {
  script: MonthScript;
  dateLabel: string;
  choices: StoryChoice[];
  onSelectChoice: (choiceId: string) => void;
  onPeekTv: () => void;
}

/**
 * Screens 05 & 06 — Auto-triggered Monthly Decision Popup & Random Event Popup.
 * Features crisp modern sans typography (Rev 7) and bold, exciting tactile card hovers (Rev 9).
 */
export const DecisionPanel: React.FC<DecisionPanelProps> = ({
  script,
  dateLabel,
  choices,
  onSelectChoice,
  onPeekTv,
}) => {
  const isEvent = Boolean(script.isRandomEvent);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C120C]/78 p-2 sm:p-4 backdrop-blur-sm">
      <AutoFitBox padding={10} className="w-[min(96vw,900px)]">
      <div
        className={`animate-modal-pop flex w-full flex-col overflow-hidden rounded-3xl border-[3px] shadow-2xl ${
          isEvent
            ? 'border-[#C44536] bg-[#FFF8F6]'
            : 'border-[#DFCBB1] bg-[#FFFBF5]'
        }`}
      >
        {/* Header */}
        <div
          className={`flex items-center justify-between gap-3 px-6 py-4 ${
            isEvent
              ? 'bg-gradient-to-r from-[#8E261B] to-[#C44536] text-white'
              : 'border-b border-[#EADBC7] bg-[#FAF3E8] text-[#2B1B12]'
          }`}
        >
          <div>
            <div className="flex items-center gap-2">
              {isEvent ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-extrabold tracking-wider text-white">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  SURPRISE RANDOM EVENT
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D46A28]/15 px-2.5 py-0.5 text-[10px] font-extrabold tracking-wider text-[#B65418]">
                  <Sparkles className="h-3.5 w-3.5" />
                  MONTH {script.month} STRATEGY CALL · {dateLabel.toUpperCase()}
                </span>
              )}
            </div>
            <h2 className="mt-1 text-xl sm:text-2xl font-extrabold tracking-tight">
              {script.title}
            </h2>
          </div>

          <button
            type="button"
            onMouseEnter={() => soundEngine.playHover()}
            onClick={() => {
              soundEngine.playTvOn();
              onPeekTv();
            }}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              isEvent
                ? 'bg-white/15 text-white hover:bg-white/25'
                : 'border border-[#DFCBB1] bg-white text-[#5C4435] hover:border-[#D46A28] hover:text-[#B65418]'
            }`}
          >
            <Tv className="h-3.5 w-3.5" />
            <span>Check Café TV</span>
          </button>
        </div>

        <div className="border-b border-[#EFE3D3] bg-[#FFFBF5] px-6 py-2.5 text-xs font-medium text-[#6B5140]">
          {isEvent
            ? 'Everyone at the counter is waiting on your call. Hover and choose how Rewinomics: Brew 2022 responds:'
            : 'Choose one strategy card to commit your shop for this month:'}
        </div>

        {/* Cards grid — Clean modern typography + dramatic tactile hover states! */}
        <div
          className={`grid grid-cols-1 gap-4 p-5 sm:p-6 ${
            choices.length === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-3'
          }`}
        >
          {choices.map((choice) => {
            const { effects } = choice;
            const tags: string[] = [];
            if (effects.cashDelta) {
              tags.push(
                `${effects.cashDelta > 0 ? '+' : '-'}$${Math.abs(effects.cashDelta).toLocaleString()} Cash`,
              );
            }
            if (effects.debtDelta) {
              tags.push(
                `${effects.debtDelta > 0 ? '+' : '-'}$${Math.abs(effects.debtDelta).toLocaleString()} Debt`,
              );
            }
            if (effects.lattePriceDelta) {
              tags.push(
                `Latte ${effects.lattePriceDelta > 0 ? '+' : ''}$${effects.lattePriceDelta.toFixed(2)}`,
              );
            }
            if (effects.muffinPriceDelta) {
              tags.push(
                `Muffin ${effects.muffinPriceDelta > 0 ? '+' : ''}$${effects.muffinPriceDelta.toFixed(2)}`,
              );
            }
            if (effects.staffDelta) {
              tags.push(`Staff ${effects.staffDelta > 0 ? '+' : ''}${effects.staffDelta}`);
            }

            return (
              <button
                key={choice.id}
                type="button"
                onMouseEnter={() => soundEngine.playHover()}
                onClick={() => onSelectChoice(choice.id)}
                className={`group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border-2 p-4 text-left transition-all duration-200 ease-out hover:-translate-y-2.5 hover:scale-[1.03] focus:outline-none ${
                  isEvent
                    ? 'border-[#E6B9B2] bg-white hover:border-[#C44536] hover:bg-gradient-to-b hover:from-[#FFFDFD] hover:to-[#FFE9E6] hover:ring-4 hover:ring-[#C44536]/25 hover:shadow-[0_24px_46px_-10px_rgba(196,69,54,0.45)]'
                    : 'border-[#E2D0B8] bg-white hover:border-[#D46A28] hover:bg-gradient-to-b hover:from-[#FFFDF9] hover:to-[#FFEED9] hover:ring-4 hover:ring-[#E69F35]/30 hover:shadow-[0_24px_46px_-10px_rgba(212,106,40,0.45)]'
                }`}
              >
                {/* Top accent bar that expands on hover */}
                <div
                  className={`absolute inset-x-0 top-0 h-1 origin-left scale-x-0 transition-transform duration-200 group-hover:scale-x-100 ${
                    isEvent ? 'bg-[#C44536]' : 'bg-[#D46A28]'
                  }`}
                />

                <div>
                  <span
                    className={`inline-block rounded-lg px-2.5 py-0.5 text-[10px] font-extrabold tracking-wider uppercase transition-colors ${
                      isEvent
                        ? 'bg-[#FCE8E6] text-[#A93226] group-hover:bg-[#C44536] group-hover:text-white'
                        : 'bg-[#F5E9D9] text-[#7D4A21] group-hover:bg-[#D46A28] group-hover:text-white'
                    }`}
                  >
                    {choice.tag}
                  </span>

                  <h3 className="mt-3 text-[15px] sm:text-base font-extrabold leading-snug tracking-tight text-[#2B1B12] transition-colors group-hover:text-[#9E4511]">
                    {choice.title}
                  </h3>

                  <p className="mt-2 text-xs leading-relaxed font-medium text-[#5F493A]">
                    {choice.description}
                  </p>
                </div>

                <div className="mt-4 border-t border-[#F0E4D5] pt-3">
                  {tags.length > 0 && (
                    <div className="mb-2.5 flex flex-wrap gap-1.5">
                      {tags.map((t) => (
                        <span
                          key={t}
                          className="rounded-md bg-[#FAF3E8] px-2 py-0.5 font-mono-cozy text-[10px] font-bold text-[#5C412E] transition-colors group-hover:bg-white"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  )}

                  <div
                    className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs font-extrabold transition-all duration-200 ${
                      isEvent
                        ? 'bg-[#FCECE9] text-[#A93226] group-hover:bg-[#C44536] group-hover:text-white group-hover:shadow-md'
                        : 'bg-[#FDF2E6] text-[#B85418] group-hover:bg-[#D46A28] group-hover:text-white group-hover:shadow-md'
                    }`}
                  >
                    <span>Select This Call</span>
                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
      </AutoFitBox>
    </div>
  );
};
