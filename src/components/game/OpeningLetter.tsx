import React, { useState } from 'react';
import { Coffee, KeyRound, Lock, Sparkles } from 'lucide-react';
import { soundEngine } from '../../engine/soundEngine.ts';
import { CharacterAvatar } from './CharacterPortraits.tsx';

interface OpeningLetterProps {
  runNumber: number;
  onStart: () => void;
}

/**
 * Screen 01 — Opening Letter (Mom & Dad's handwritten letter + single Mode Selector button).
 * Sized to fit cleanly inside h-screen with zero vertical scroll.
 */
export const OpeningLetter: React.FC<OpeningLetterProps> = ({ runNumber, onStart }) => {
  const [showModeInfo, setShowModeInfo] = useState(false);

  return (
    <div className="relative flex h-[100dvh] w-screen items-center justify-center overflow-hidden bg-[#F6EFE4] px-4 py-3 text-[#2B1B12]">
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 20% 20%, rgba(230, 159, 53, 0.16), transparent 55%), radial-gradient(circle at 80% 80%, rgba(212, 106, 40, 0.15), transparent 55%)',
        }}
      />

      <div className="compact-modal-scale animate-modal-pop relative z-10 w-full max-w-2xl">
        {/* Top brand stamp + Single Mode Selector Button */}
        <div className="mb-3 flex items-center justify-between">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#DEC9AD] bg-[#FFFBF5] px-3.5 py-1 shadow-sm">
            <Coffee className="h-4 w-4 text-[#D46A28]" />
            <span className="font-serif-cozy text-sm font-bold tracking-tight text-[#2B1B12]">
              Morning Pour
            </span>
            <span className="text-xs text-[#7A614F]">· Business Survival Sandbox</span>
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowModeInfo((v) => !v)}
              className="inline-flex items-center gap-2 rounded-full border border-[#2F7D57]/40 bg-[#E6F4EC] px-3.5 py-1 text-xs font-bold text-[#1F5C3F] shadow-sm transition hover:border-[#2F7D57] hover:bg-[#d8efe2]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Mode: Learner</span>
              <span className="rounded bg-[#2F7D57] px-1.5 py-0.5 text-[10px] text-white">
                Switch ▾
              </span>
            </button>

            {showModeInfo && (
              <div className="animate-modal-pop absolute right-0 z-30 mt-2 w-72 rounded-2xl border border-[#DFCBB1] bg-[#FFFBF5] p-3.5 shadow-xl">
                <p className="text-[11px] font-bold tracking-wider text-[#8C6D56] uppercase">
                  Select Game Mode
                </p>

                <button
                  type="button"
                  onClick={() => setShowModeInfo(false)}
                  className="mt-2 flex w-full items-start gap-2.5 rounded-xl border-2 border-[#2F7D57] bg-[#F2FAF5] p-2.5 text-left"
                >
                  <div className="mt-0.5 h-2.5 w-2.5 shrink-0 rounded-full bg-[#2F7D57]" />
                  <div>
                    <p className="text-xs font-bold text-[#1F5C3F]">Learner Mode (Active)</p>
                    <p className="mt-0.5 text-[11px] leading-snug text-[#5A4638]">
                      Story-driven 24-month decisions, Napkin Math, inline paid advice, and real FRED data.
                    </p>
                  </div>
                </button>

                <div className="mt-2 flex w-full cursor-not-allowed items-start gap-2.5 rounded-xl border border-dashed border-[#D3BFA6] bg-[#F8F1E7] p-2.5 text-left opacity-75">
                  <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8C6D56]" />
                  <div>
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-bold text-[#6E5645]">Expert Mode</p>
                      <span className="rounded-full bg-[#E8D8C3] px-2 py-0.5 text-[10px] font-bold text-[#6E5645]">
                        Coming Soon
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] leading-snug text-[#7A614F]">
                      Manual pricing, bean ordering, marketing spend &amp; bank credit controls.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Stationery Paper Card */}
        <div className="rounded-3xl border-2 border-[#DFCBB1] bg-[#FFFBF5] p-5 sm:p-7 shadow-[0_20px_50px_rgba(43,27,18,0.12)]">
          <div className="flex items-center justify-between border-b border-dashed border-[#DFCBB1] pb-3">
            <div>
              <p className="font-mono-cozy text-[11px] font-bold tracking-widest text-[#A66B3C] uppercase">
                July 1, 2021 · 6:45 AM {runNumber > 1 ? `· Loop #${runNumber}` : ''}
              </p>
              <h1 className="font-serif-cozy mt-0.5 text-2xl sm:text-3xl font-bold text-[#2B1B12]">
                A Note on the Espresso Counter
              </h1>
            </div>
            <div className="hidden sm:flex h-11 w-11 items-center justify-center rounded-2xl border border-[#E7D4BA] bg-[#FAF1E4]">
              <KeyRound className="h-5 w-5 text-[#D46A28]" />
            </div>
          </div>

          <div className="font-hand-cozy mt-4 space-y-2.5 text-lg sm:text-[22px] leading-snug text-[#3D271B]">
            <p>Dear kid,</p>
            <p>
              Six months ago we gave you this little coffee shop and{' '}
              <strong className="text-[#2F7D57]">$25,000</strong> in the business account. You kept
              it alive through the worst of COVID, and we’re proud of you.
            </p>
            <p>
              We’re not asking you to get rich. Just <strong>don’t let the money shrink</strong>{' '}
              over the next two years (July 2021 – June 2023). We’ll text every few months to check
              in. If the shop isn’t really making money, we’ll sell it—no hard feelings.
            </p>
            <p className="pt-0.5 text-right text-xl sm:text-2xl font-bold text-[#6B442A]">
              — Love, Mom &amp; Dad
            </p>
          </div>

          {/* Maya's P.S. note */}
          <div className="mt-4 flex items-center gap-3 rounded-2xl border border-[#CFE2D5] bg-[#F2FAF5] p-3">
            <CharacterAvatar character="maya" size={48} />
            <div className="text-xs sm:text-sm leading-snug text-[#284434]">
              <p className="text-[10px] font-extrabold tracking-wide text-[#2F7D57] uppercase">
                P.S. Be nice to Maya. She knows more than you think.
              </p>
              <p className="mt-0.5">
                “Morning, boss. The grinder is warm, the TV news is coming on, and Hale is already
                waiting for his double espresso.”
              </p>
            </div>
          </div>

          {/* Starting facts strip */}
          <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl border border-[#EADBC7] bg-[#FAF3E8] p-2.5 text-center">
            <div>
              <p className="text-[10px] font-semibold text-[#7A614F]">Starting Cash</p>
              <p className="font-mono-cozy text-sm font-bold text-[#2F7D57]">$25,000</p>
            </div>
            <div className="border-x border-[#E2CEB4]">
              <p className="text-[10px] font-semibold text-[#7A614F]">Survival Run</p>
              <p className="font-mono-cozy text-sm font-bold text-[#2B1B12]">24 Months</p>
            </div>
            <div>
              <p className="text-[10px] font-semibold text-[#7A614F]">Macro Engine</p>
              <p className="font-mono-cozy text-sm font-bold text-[#D46A28]">9 Real FRED Series</p>
            </div>
          </div>

          <button
            type="button"
            onMouseEnter={() => soundEngine.playHover()}
            onClick={() => {
              soundEngine.unlock();
              soundEngine.playClick();
              onStart();
            }}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#D46A28] px-6 py-3.5 text-sm sm:text-base font-extrabold text-white shadow-lg shadow-[#D46A28]/25 transition hover:bg-[#BA591D] active:scale-[0.99]"
          >
            <span>Unlock the Shop Door — July 1, 2021</span>
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>
    </div>
  );
};
