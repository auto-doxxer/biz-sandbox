import React from 'react';
import { ArrowRight, SlidersHorizontal, Sparkles } from 'lucide-react';
import { soundEngine } from '../../engine/soundEngine.ts';
import { AutoFitBox } from './AutoFitBox.tsx';
import { CharacterAvatar } from './CharacterPortraits.tsx';
import { tryLockMobileLandscape } from './RotatePhoneOverlay.tsx';

interface TitleScreenProps {
  onStart: () => void;
  onStartExpert: () => void;
}

/**
 * Landing Title Screen shown when a player first opens the link:
 * - Desktop / tall screens: vertical centered emblem + title + cast + Start button
 * - Mobile Landscape (short screens <= 540px height): native 2-column horizontal hero
 * - Wrapped in AutoFitBox so the Start button is NEVER clipped on any phone or tablet.
 */
export const TitleScreen: React.FC<TitleScreenProps> = ({ onStart, onStartExpert }) => {
  return (
    <div className="relative flex h-[100dvh] w-screen flex-col items-center justify-center overflow-hidden bg-[#F5EADC] px-4 text-[#2B1B12] select-none">
      {/* Warm morning sunlight & cozy café depth */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 78% 18%, rgba(255, 236, 184, 0.85) 0%, rgba(245, 234, 220, 0.25) 48%, rgba(221, 195, 162, 0.72) 100%)',
        }}
      />

      {/* Diagonal sunbeam accent */}
      <div
        className="pointer-events-none absolute -top-16 right-[14%] h-[120vh] w-80 -rotate-18 opacity-25"
        style={{
          background:
            'linear-gradient(180deg, rgba(255, 245, 212, 0.95) 0%, rgba(255, 230, 165, 0) 100%)',
        }}
      />

      {/* Cozy hanging Edison pendant lamps at ceiling */}
      <div className="pointer-events-none hidden sm:flex absolute top-0 left-[18%] flex-col items-center opacity-85 [@media(max-height:540px)]:scale-75 [@media(max-height:540px)]:origin-top">
        <div className="h-14 w-[2px] bg-[#5C3A21]" />
        <div className="h-4 w-8 rounded-t-full bg-[#3A2416]" />
        <div className="h-5 w-5 -mt-1 rounded-full bg-[#FBE5A2] shadow-[0_0_28px_10px_rgba(246,195,90,0.5)]" />
      </div>
      <div className="pointer-events-none hidden sm:flex absolute top-0 right-[18%] flex-col items-center opacity-85 [@media(max-height:540px)]:scale-75 [@media(max-height:540px)]:origin-top">
        <div className="h-12 w-[2px] bg-[#5C3A21]" />
        <div className="h-4 w-8 rounded-t-full bg-[#3A2416]" />
        <div className="h-5 w-5 -mt-1 rounded-full bg-[#FBE5A2] shadow-[0_0_28px_10px_rgba(246,195,90,0.5)]" />
      </div>

      {/* Bottom warm wooden café counter horizon */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 [@media(max-height:540px)]:h-10 border-t-[5px] border-[#472D1E] bg-gradient-to-t from-[#4B2E1A] via-[#6D4428] to-[#8F5D3A]" />

      {/* Center Hero Content — Auto-switches to 2-column horizontal on short mobile landscape */}
      <AutoFitBox padding={14} className="relative z-10">
        <div className="animate-modal-pop flex flex-col items-center text-center [@media(max-height:540px)]:flex-row [@media(max-height:540px)]:items-center [@media(max-height:540px)]:gap-8 [@media(max-height:540px)]:text-left">
          {/* Left Block: Steaming Cup + Title + Tagline */}
          <div className="flex max-w-xl flex-col items-center [@media(max-height:540px)]:max-w-sm [@media(max-height:540px)]:items-start">
            <div className="animate-float-gentle relative mb-3 flex flex-col items-center [@media(max-height:540px)]:mb-1.5">
              <div className="mb-1 flex items-end gap-2">
                <div className="animate-steam h-4 w-1.5 rounded-full bg-[#B88454]/55 blur-[0.5px]" />
                <div className="animate-steam h-6 w-2 rounded-full bg-[#D46A28]/50 blur-[0.5px] [animation-delay:650ms]" />
                <div className="animate-steam h-4 w-1.5 rounded-full bg-[#B88454]/55 blur-[0.5px] [animation-delay:1300ms]" />
              </div>
              <svg
                viewBox="0 0 110 82"
                className="h-18 w-24 [@media(max-height:540px)]:h-12 [@media(max-height:540px)]:w-16 drop-shadow-[0_12px_18px_rgba(43,27,18,0.2)]"
                fill="none"
              >
                <ellipse cx="52" cy="70" rx="44" ry="8" fill="#DFCBB1" stroke="#6B442A" strokeWidth="3" />
                <path
                  d="M78 28 C96 28, 96 54, 76 54"
                  stroke="#6B442A"
                  strokeWidth="6"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d="M78 28 C93 28, 93 54, 76 54"
                  stroke="#FFFBF5"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d="M20 22 H82 L76 58 C74 66, 66 70, 51 70 C36 70, 28 66, 26 58 Z"
                  fill="#FFFBF5"
                  stroke="#6B442A"
                  strokeWidth="3.2"
                />
                <path d="M23 39 H79 L77.5 49 H24.5 Z" fill="#2F7D57" />
                <ellipse cx="51" cy="22" rx="31" ry="7.5" fill="#6B3E26" stroke="#472D1E" strokeWidth="2.5" />
                <path d="M43 22 Q51 17 59 22 Q51 27 43 22 Z" fill="#F5DFC2" />
              </svg>
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D8BFA0] bg-[#FFFBF5]/90 px-3.5 py-0.5 font-mono-cozy text-[10px] font-bold tracking-[0.15em] text-[#8C5427] uppercase shadow-sm">
              <Sparkles className="h-3 w-3 text-[#D46A28]" />
              A Real-Data Economic Survival Sim
            </span>

            <h1 className="font-serif-cozy mt-2 text-4xl sm:text-6xl [@media(max-height:540px)]:text-3xl font-bold tracking-tight text-[#2B1B12] drop-shadow-[0_2px_0_rgba(255,251,245,0.9)]">
              Rewinomics:{' '}
              <span className="text-[#D46A28]">Brew 2022</span>
            </h1>

            <p className="mt-2.5 max-w-lg text-sm sm:text-base [@media(max-height:540px)]:mt-1.5 [@media(max-height:540px)]:text-xs font-semibold leading-relaxed text-[#634A3A]">
              One neighborhood coffee shop. Twenty-four months of frost, inflation, and interest-rate
              shocks — powered by real U.S. economic history.
            </p>
          </div>

          {/* Right Block: Cozy Cast Preview + Single Dominant Start Button */}
          <div className="mt-5 flex flex-col items-center [@media(max-height:540px)]:mt-0">
            <div className="flex items-end justify-center gap-2.5 sm:gap-3.5">
              <div className="translate-y-1 transition-transform hover:-translate-y-1">
                <CharacterAvatar character="rosa" size={48} className="rounded-xl border-2" />
              </div>
              <div className="transition-transform hover:-translate-y-1.5">
                <CharacterAvatar character="jake" size={56} className="rounded-2xl border-2" />
              </div>
              <div className="-translate-y-1.5 transition-transform hover:-translate-y-3">
                <CharacterAvatar character="maya" size={68} className="rounded-2xl border-[3px] shadow-lg" />
              </div>
              <div className="transition-transform hover:-translate-y-1.5">
                <CharacterAvatar character="hale" size={56} className="rounded-2xl border-2" />
              </div>
              <div className="translate-y-1 transition-transform hover:-translate-y-1">
                <CharacterAvatar character="dev" size={48} className="rounded-xl border-2" />
              </div>
            </div>

            <div className="mt-6 [@media(max-height:540px)]:mt-4 flex flex-col sm:flex-row items-center gap-3">
              <button
                type="button"
                onMouseEnter={() => soundEngine.playHover()}
                onClick={() => {
                  void tryLockMobileLandscape();
                  soundEngine.unlock();
                  soundEngine.setBgm('calm');
                  soundEngine.playCorrect();
                  onStart();
                }}
                className="group inline-flex cursor-pointer items-center justify-center gap-2.5 rounded-2xl border-2 border-[#F5C16C] bg-gradient-to-b from-[#DF7631] to-[#C2591A] px-9 py-3.5 text-base sm:text-lg font-extrabold tracking-wide text-white shadow-[0_18px_40px_-8px_rgba(212,106,40,0.55)] transition-all duration-200 hover:-translate-y-1 hover:scale-[1.03] hover:shadow-[0_24px_48px_-8px_rgba(212,106,40,0.7)] active:scale-[0.98]"
              >
                <span>Story Mode</span>
                <ArrowRight className="h-5 w-5 transition-transform duration-200 group-hover:translate-x-1.5" />
              </button>

              <button
                type="button"
                onMouseEnter={() => soundEngine.playHover()}
                onClick={() => {
                  void tryLockMobileLandscape();
                  soundEngine.unlock();
                  soundEngine.setBgm('calm');
                  soundEngine.playClick();
                  onStartExpert();
                }}
                className="group inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-[#6B442A] bg-[#2B1B12] px-7 py-3.5 text-base sm:text-lg font-extrabold tracking-wide text-[#FFFBF5] shadow-[0_14px_30px_-8px_rgba(43,27,18,0.45)] transition-all duration-200 hover:-translate-y-1 hover:scale-[1.03] hover:border-[#F5C16C] hover:bg-[#3A2416] active:scale-[0.98]"
              >
                <SlidersHorizontal className="h-4 w-4 text-[#F5C16C]" />
                <span>Expert Sandbox</span>
                <span className="rounded-full bg-[#F5C16C] px-2 py-0.5 text-[10px] font-extrabold text-[#2B1B12]">
                  NEW
                </span>
              </button>
            </div>
          </div>
        </div>
      </AutoFitBox>
    </div>
  );
};
