import React, { useState } from 'react';
import { Coffee, KeyRound, SlidersHorizontal, Sparkles } from 'lucide-react';
import { soundEngine } from '../../engine/soundEngine.ts';
import { AutoFitBox } from './AutoFitBox.tsx';
import { CharacterAvatar } from './CharacterPortraits.tsx';

interface OpeningLetterProps {
  runNumber: number;
  onStart: () => void;
  onSelectExpert: () => void;
}

/**
 * Screen 01 — Opening Letter (Mom & Dad's handwritten letter + single Mode Selector button).
 * Automatically adapts to a crisp 2-column horizontal layout on Mobile Landscape AND
 * uses AutoFitBox so the Unlock button is 100% visible and tappable on every device!
 */
export const OpeningLetter: React.FC<OpeningLetterProps> = ({
  runNumber,
  onStart,
  onSelectExpert,
}) => {
  const [showModeInfo, setShowModeInfo] = useState(false);

  return (
    <div className="relative flex h-[100dvh] w-screen items-center justify-center overflow-hidden bg-[#F6EFE4] px-3 py-2 text-[#2B1B12]">
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 20% 20%, rgba(230, 159, 53, 0.16), transparent 55%), radial-gradient(circle at 80% 80%, rgba(212, 106, 40, 0.15), transparent 55%)',
        }}
      />

      <AutoFitBox padding={10} className="relative z-10 w-[min(94vw,680px)] [@media(max-height:540px)]:w-[min(96vw,780px)]">
        <div className="animate-modal-pop w-full">
          {/* Top brand stamp + Single Mode Selector Button */}
          <div className="mb-2.5 flex items-center justify-between gap-2 [@media(max-height:540px)]:mb-1.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#DEC9AD] bg-[#FFFBF5] px-3 py-1 shadow-sm">
              <Coffee className="h-3.5 w-3.5 text-[#D46A28]" />
              <span className="font-serif-cozy text-xs sm:text-sm font-bold tracking-tight text-[#2B1B12]">
                Rewinomics: Brew 2022
              </span>
              <span className="hidden sm:inline text-xs text-[#7A614F]">· Jul 2021 – Jun 2023</span>
            </div>

            <div className="relative">
              <button
                type="button"
                onMouseEnter={() => soundEngine.playHover()}
                onClick={() => {
                  soundEngine.playClick();
                  setShowModeInfo((v) => !v);
                }}
                className="inline-flex items-center gap-2 rounded-full border border-[#2F7D57]/40 bg-[#E6F4EC] px-3 py-1 text-xs font-bold text-[#1F5C3F] shadow-sm transition hover:border-[#2F7D57] hover:bg-[#d8efe2]"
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

                  <button
                    type="button"
                    onMouseEnter={() => soundEngine.playHover()}
                    onClick={() => {
                      soundEngine.playClick();
                      setShowModeInfo(false);
                      onSelectExpert();
                    }}
                    className="mt-2 flex w-full cursor-pointer items-start gap-2.5 rounded-xl border-2 border-[#D46A28]/50 bg-[#FDF6EE] p-2.5 text-left transition hover:border-[#D46A28] hover:bg-[#FCECDD]"
                  >
                    <SlidersHorizontal className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D46A28]" />
                    <div>
                      <div className="flex items-center gap-1.5">
                        <p className="text-xs font-bold text-[#2B1B12]">Expert Sandbox Mode</p>
                        <span className="rounded-full bg-[#D46A28] px-2 py-0.5 text-[10px] font-bold text-white">
                          Playable
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] leading-snug text-[#634A3A]">
                        Full manual pricing, 1-month bean orders, marketing, credit line &amp; live FRED charts.
                      </p>
                    </div>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Stationery Paper Card — 2-column on short mobile landscape, 1-column on normal screens */}
          <div className="rounded-3xl border-2 border-[#DFCBB1] bg-[#FFFBF5] p-5 sm:p-6 [@media(max-height:540px)]:p-4 shadow-[0_20px_50px_rgba(43,27,18,0.12)]">
            <div className="flex items-center justify-between border-b border-dashed border-[#DFCBB1] pb-2.5 [@media(max-height:540px)]:pb-2">
              <div>
                <p className="font-mono-cozy text-[10px] sm:text-[11px] font-bold tracking-widest text-[#A66B3C] uppercase">
                  July 1, 2021 · 6:45 AM {runNumber > 1 ? `· Loop #${runNumber}` : ''}
                </p>
                <h1 className="font-serif-cozy mt-0.5 text-xl sm:text-3xl [@media(max-height:540px)]:text-xl font-bold text-[#2B1B12]">
                  A Note on the Espresso Counter
                </h1>
              </div>
              <div className="hidden sm:flex h-10 w-10 items-center justify-center rounded-2xl border border-[#E7D4BA] bg-[#FAF1E4]">
                <KeyRound className="h-5 w-5 text-[#D46A28]" />
              </div>
            </div>

            <div className="mt-3.5 grid grid-cols-1 gap-4 [@media(max-height:540px)]:mt-2.5 [@media(max-height:540px)]:grid-cols-12 [@media(max-height:540px)]:items-center [@media(max-height:540px)]:gap-4">
              {/* Mom & Dad Letter */}
              <div className="font-hand-cozy space-y-2 text-lg sm:text-[21px] [@media(max-height:540px)]:col-span-7 [@media(max-height:540px)]:space-y-1 [@media(max-height:540px)]:text-[16px] leading-snug text-[#3D271B]">
                <p>Dear kid,</p>
                <p>
                  Six months ago we gave you this little coffee shop and{' '}
                  <strong className="text-[#2F7D57]">$25,000</strong> in the business account. You
                  kept it alive through the worst of COVID, and we’re proud of you.
                </p>
                <p>
                  We’re not asking you to get rich. Just <strong>don’t let the money shrink</strong>{' '}
                  over the next two years (July 2021 – June 2023). We’ll text every few months to
                  check in. If the shop isn’t really making money, we’ll sell it—no hard feelings.
                </p>
                <p className="text-right text-xl [@media(max-height:540px)]:text-lg font-bold text-[#6B442A]">
                  — Love, Mom &amp; Dad
                </p>
              </div>

              {/* Maya P.S. + Starting Facts + Primary CTA */}
              <div className="space-y-3 [@media(max-height:540px)]:col-span-5 [@media(max-height:540px)]:space-y-2">
                <div className="flex items-center gap-2.5 rounded-2xl border border-[#CFE2D5] bg-[#F2FAF5] p-2.5">
                  <CharacterAvatar character="maya" size={44} />
                  <div className="text-xs leading-snug text-[#284434]">
                    <p className="text-[10px] font-extrabold tracking-wide text-[#2F7D57] uppercase">
                      P.S. Be nice to Maya.
                    </p>
                    <p className="mt-0.5 text-[11px]">
                      “Morning, boss. Grinder’s warm and Hale’s already waiting.”
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-[#EADBC7] bg-[#FAF3E8] p-2 text-center">
                  <div>
                    <p className="text-[9px] font-semibold text-[#7A614F]">Cash</p>
                    <p className="font-mono-cozy text-xs font-bold text-[#2F7D57]">$25,000</p>
                  </div>
                  <div className="border-x border-[#E2CEB4]">
                    <p className="text-[9px] font-semibold text-[#7A614F]">Run</p>
                    <p className="font-mono-cozy text-xs font-bold text-[#2B1B12]">24 Mo</p>
                  </div>
                  <div>
                    <p className="text-[9px] font-semibold text-[#7A614F]">Data</p>
                    <p className="font-mono-cozy text-xs font-bold text-[#D46A28]">9 FRED</p>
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
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#D46A28] px-5 py-3 text-sm font-extrabold text-white shadow-lg shadow-[#D46A28]/25 transition hover:bg-[#BA591D] active:scale-[0.99]"
                >
                  <span>Unlock the Shop Door — Jul 1, 2021</span>
                  <span aria-hidden="true">→</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </AutoFitBox>
    </div>
  );
};
