import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, History, Sparkles, X } from 'lucide-react';
import type { LoopMemory } from '../../types/story.ts';
import { AutoFitBox } from './AutoFitBox.tsx';

interface MemoriesModalProps {
  memories: LoopMemory[];
  runNumber: number;
  onClose: () => void;
}

/**
 * Saved Time Loop Memories — Animated Slide Carousel (ZERO Scrollbars!).
 */
export const MemoriesModal: React.FC<MemoriesModalProps> = ({
  memories,
  runNumber,
  onClose,
}) => {
  const [idx, setIdx] = useState(Math.max(0, memories.length - 1));
  const [dir, setDir] = useState<'right' | 'left'>('right');

  const current = memories[idx];

  const go = (next: number) => {
    const clamped = Math.max(0, Math.min(memories.length - 1, next));
    if (clamped === idx) return;
    setDir(clamped > idx ? 'right' : 'left');
    setIdx(clamped);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C120C]/76 p-2 sm:p-4 backdrop-blur-sm">
      <AutoFitBox padding={10} className="w-[min(96vw,660px)]">
      <div className="animate-modal-pop flex w-full flex-col overflow-hidden rounded-3xl border-2 border-[#DFCBB1] bg-[#FFFBF5] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#EADBC7] bg-[#FAF3E8] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <History className="h-5 w-5 text-[#D46A28]" />
            <div>
              <p className="text-[11px] font-bold tracking-widest text-[#A66B3C] uppercase">
                Time Loop Journal · Current Run #{runNumber}
              </p>
              <h2 className="font-serif-cozy text-xl font-bold text-[#2B1B12]">
                Saved Loop Memories
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#DFCBB1] bg-white p-1.5 text-[#5C4435] hover:bg-[#F1E4D1]"
            aria-label="Close Memories"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-hidden p-6">
          {memories.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-[#DFCBB1] bg-[#FAF3E8] p-8 text-center">
              <Sparkles className="mx-auto h-8 w-8 text-[#D46A28]" />
              <h3 className="font-serif-cozy mt-3 text-lg font-bold text-[#2B1B12]">
                Your First Timeline
              </h3>
              <p className="mt-1.5 text-sm text-[#6B5140]">
                Finish this 24-month run (win or lose) to unlock the Time Loop. Lessons from past
                runs and your previous cash line will stay saved here!
              </p>
            </div>
          ) : (
            current && (
              <div
                key={current.runNumber}
                className={`rounded-2xl border border-[#E2D0B8] bg-white p-5 shadow-sm ${
                  dir === 'right' ? 'animate-slide-right' : 'animate-slide-left'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#2B1B12] font-serif-cozy text-2xl font-bold text-[#F5C16C]">
                      {current.rank}
                    </span>
                    <div>
                      <p className="text-xs font-bold text-[#A66B3C] uppercase">
                        Run #{current.runNumber}
                      </p>
                      <h3 className="font-serif-cozy text-lg font-bold text-[#2B1B12]">
                        {current.endingTitle}
                      </h3>
                    </div>
                  </div>
                  <div className="text-right font-mono-cozy text-xs text-[#5C4435]">
                    <p className="font-bold">Net Worth: ${current.finalNetWorth.toLocaleString()}</p>
                    <p>Decision Quality: {current.decisionQualityPct}%</p>
                  </div>
                </div>

                <ul className="mt-4 space-y-2 border-t border-[#F0E4D5] pt-3.5 text-xs leading-relaxed text-[#5C4435]">
                  {current.topLessons.slice(0, 3).map((lesson, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#D46A28]" />
                      <span>{lesson}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )
          )}
        </div>

        {memories.length > 1 && (
          <div className="flex items-center justify-between border-t border-[#EADBC7] bg-[#FAF3E8] px-6 py-3">
            <button
              type="button"
              disabled={idx === 0}
              onClick={() => go(idx - 1)}
              className="inline-flex items-center gap-1 rounded-xl border border-[#DFCBB1] bg-white px-3 py-1.5 text-xs font-bold text-[#5C4435] hover:bg-[#F1E4D1] disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Older Run</span>
            </button>

            <span className="font-mono-cozy text-xs font-bold text-[#7A614F]">
              Run {idx + 1} of {memories.length}
            </span>

            <button
              type="button"
              disabled={idx === memories.length - 1}
              onClick={() => go(idx + 1)}
              className="inline-flex items-center gap-1 rounded-xl bg-[#2B1B12] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#472D1E] disabled:opacity-40"
            >
              <span>Newer Run</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
      </AutoFitBox>
    </div>
  );
};
