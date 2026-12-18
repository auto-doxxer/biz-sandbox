import React from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { soundEngine } from '../../engine/soundEngine.ts';
import { CharacterAvatar } from './CharacterPortraits.tsx';
import { tryLockMobileLandscape } from './RotatePhoneOverlay.tsx';

interface TitleScreenProps {
  onStart: () => void;
}

/**
 * Landing Title Screen shown when a player first opens the link:
 * Warm Morning Pour cafe ambience, animated steaming coffee emblem,
 * cast preview, and a single dominant tactile Start button (ZERO scrollbars).
 */
export const TitleScreen: React.FC<TitleScreenProps> = ({ onStart }) => {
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
      <div className="pointer-events-none absolute top-0 left-[20%] flex flex-col items-center opacity-85">
        <div className="h-16 w-[2px] bg-[#5C3A21]" />
        <div className="h-4 w-8 rounded-t-full bg-[#3A2416]" />
        <div className="h-5 w-5 -mt-1 rounded-full bg-[#FBE5A2] shadow-[0_0_28px_10px_rgba(246,195,90,0.5)]" />
      </div>
      <div className="pointer-events-none absolute top-0 right-[20%] flex flex-col items-center opacity-85">
        <div className="h-14 w-[2px] bg-[#5C3A21]" />
        <div className="h-4 w-8 rounded-t-full bg-[#3A2416]" />
        <div className="h-5 w-5 -mt-1 rounded-full bg-[#FBE5A2] shadow-[0_0_28px_10px_rgba(246,195,90,0.5)]" />
      </div>

      {/* Bottom warm wooden café counter horizon */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 border-t-[6px] border-[#472D1E] bg-gradient-to-t from-[#4B2E1A] via-[#6D4428] to-[#8F5D3A]" />

      {/* Center Hero Content */}
      <div className="compact-modal-scale animate-modal-pop relative z-10 flex max-w-2xl flex-col items-center text-center">
        {/* Steaming Ceramic Morning Pour Coffee Emblem */}
        <div className="animate-float-gentle relative mb-4 flex flex-col items-center">
          {/* Rising steam wisps */}
          <div className="mb-1 flex items-end gap-2.5">
            <div className="animate-steam h-5 w-1.5 rounded-full bg-[#B88454]/55 blur-[0.5px]" />
            <div className="animate-steam h-7 w-2 rounded-full bg-[#D46A28]/50 blur-[0.5px] [animation-delay:650ms]" />
            <div className="animate-steam h-5 w-1.5 rounded-full bg-[#B88454]/55 blur-[0.5px] [animation-delay:1300ms]" />
          </div>
          <svg viewBox="0 0 110 82" className="h-20 w-28 drop-shadow-[0_12px_18px_rgba(43,27,18,0.2)]" fill="none">
            {/* Saucer */}
            <ellipse cx="52" cy="70" rx="44" ry="8" fill="#DFCBB1" stroke="#6B442A" strokeWidth="3" />
            {/* Cup handle */}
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
            {/* Ceramic cup body */}
            <path
              d="M20 22 H82 L76 58 C74 66, 66 70, 51 70 C36 70, 28 66, 26 58 Z"
              fill="#FFFBF5"
              stroke="#6B442A"
              strokeWidth="3.2"
            />
            {/* Sage café band */}
            <path d="M23 39 H79 L77.5 49 H24.5 Z" fill="#2F7D57" />
            {/* Espresso & latte art top */}
            <ellipse cx="51" cy="22" rx="31" ry="7.5" fill="#6B3E26" stroke="#472D1E" strokeWidth="2.5" />
            <path d="M43 22 Q51 17 59 22 Q51 27 43 22 Z" fill="#F5DFC2" />
          </svg>
        </div>

        {/* Subtitle stamp */}
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D8BFA0] bg-[#FFFBF5]/90 px-4 py-1 font-mono-cozy text-[11px] font-bold tracking-[0.16em] text-[#8C5427] uppercase shadow-sm">
          <Sparkles className="h-3.5 w-3.5 text-[#D46A28]" />
          Business Survival Sandbox · Est. 2001
        </span>

        {/* Main Title */}
        <h1 className="font-serif-cozy mt-3 text-5xl sm:text-7xl font-bold tracking-tight text-[#2B1B12] drop-shadow-[0_2px_0_rgba(255,251,245,0.9)]">
          Morning Pour
        </h1>

        <p className="mt-3 max-w-lg text-sm sm:text-base font-semibold leading-relaxed text-[#634A3A]">
          One neighborhood coffee shop. Twenty-four months of frost, inflation, and interest-rate
          shocks — powered by real U.S. economic history.
        </p>

        {/* Cozy Cast Preview Strip */}
        <div className="mt-6 flex items-end justify-center gap-3 sm:gap-4">
          <div className="translate-y-1 transition-transform hover:-translate-y-1">
            <CharacterAvatar character="rosa" size={52} className="rounded-xl border-2" />
          </div>
          <div className="transition-transform hover:-translate-y-1.5">
            <CharacterAvatar character="jake" size={62} className="rounded-2xl border-2" />
          </div>
          <div className="-translate-y-1.5 transition-transform hover:-translate-y-3">
            <CharacterAvatar character="maya" size={74} className="rounded-2xl border-[3px] shadow-lg" />
          </div>
          <div className="transition-transform hover:-translate-y-1.5">
            <CharacterAvatar character="hale" size={62} className="rounded-2xl border-2" />
          </div>
          <div className="translate-y-1 transition-transform hover:-translate-y-1">
            <CharacterAvatar character="dev" size={52} className="rounded-xl border-2" />
          </div>
        </div>

        {/* Single Dominant Start Button */}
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
          className="group mt-7 inline-flex cursor-pointer items-center justify-center gap-3 rounded-2xl border-2 border-[#F5C16C] bg-gradient-to-b from-[#DF7631] to-[#C2591A] px-12 py-4 text-lg sm:text-xl font-extrabold tracking-wide text-white shadow-[0_18px_40px_-8px_rgba(212,106,40,0.55)] transition-all duration-200 hover:-translate-y-1 hover:scale-[1.03] hover:shadow-[0_24px_48px_-8px_rgba(212,106,40,0.7)] active:scale-[0.98]"
        >
          <span>Start</span>
          <ArrowRight className="h-5 w-5 transition-transform duration-200 group-hover:translate-x-1.5" />
        </button>
      </div>
    </div>
  );
};
