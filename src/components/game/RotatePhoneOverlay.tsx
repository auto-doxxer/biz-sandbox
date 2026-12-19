import React, { useEffect, useState } from 'react';
import { Coffee, Maximize2, RotateCw } from 'lucide-react';

/**
 * Best-effort automatic Landscape orientation lock for mobile browsers (Android Chrome / Edge / PWA).
 * Fails silently on desktop browsers or iOS Safari where orientation.lock is unsupported.
 */
export async function tryLockMobileLandscape(): Promise<void> {
  if (typeof window === 'undefined') return;
  const isTouchMobile =
    window.matchMedia?.('(pointer: coarse)').matches || window.innerWidth < 900;
  if (!isTouchMobile) return;

  try {
    const docEl = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void>;
    };
    if (!document.fullscreenElement) {
      if (docEl.requestFullscreen) {
        await docEl.requestFullscreen();
      } else if (docEl.webkitRequestFullscreen) {
        await docEl.webkitRequestFullscreen();
      }
    }
  } catch {
    // Fullscreen blocked or unsupported — continue safely
  }

  try {
    const orientation = screen.orientation as ScreenOrientation & {
      lock?: (orientation: string) => Promise<void>;
    };
    if (orientation && typeof orientation.lock === 'function') {
      await orientation.lock('landscape');
    }
  } catch {
    // Orientation lock unsupported on this OS/browser — user can rotate physically
  }
}

/**
 * Shown only when a mobile user holds their phone in Portrait orientation.
 * Lets Android users tap once to jump straight into Fullscreen Landscape,
 * or politely guides iOS users to rotate their device (with an optional dismiss link).
 */
export const RotatePhoneOverlay: React.FC = () => {
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const check = () => {
      const portrait = window.innerWidth < 768 && window.innerHeight > window.innerWidth;
      setIsPortraitMobile(portrait);
      if (!portrait) {
        setDismissed(false);
      }
    };
    check();
    window.addEventListener('resize', check);
    window.addEventListener('orientationchange', check);
    return () => {
      window.removeEventListener('resize', check);
      window.removeEventListener('orientationchange', check);
    };
  }, []);

  if (!isPortraitMobile || dismissed) return null;

  return (
    <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#23150E]/96 px-6 text-center text-[#FFFBF5] backdrop-blur-md">
      <div className="animate-modal-pop flex max-w-xs flex-col items-center rounded-3xl border-2 border-[#6B442A] bg-[#2F1E15] p-6 shadow-2xl">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#8A5D3B] bg-[#3E281C]">
          <RotateCw className="h-8 w-8 animate-spin text-[#E69F35] [animation-duration:4s]" />
        </div>

        <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#3E281C] px-3 py-1 text-[10px] font-bold tracking-widest text-[#F5C16C] uppercase">
          <Coffee className="h-3 w-3" />
          Rewinomics: Brew 2022
        </div>

        <h2 className="font-serif-cozy mt-2 text-2xl font-bold text-white">
          Rotate to Landscape
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-[#D8C2AC]">
          Turn your phone sideways for the full café counter, Wall TV, and crisp strategy cards.
        </p>

        <button
          type="button"
          onClick={() => {
            void tryLockMobileLandscape();
          }}
          className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#D46A28] px-5 py-3 text-xs font-extrabold text-white shadow-lg transition hover:bg-[#B8571C]"
        >
          <Maximize2 className="h-4 w-4" />
          <span>Auto-Switch to Landscape</span>
        </button>

        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="mt-3 text-[11px] font-semibold text-[#A88F7A] underline underline-offset-4 hover:text-[#F5C16C]"
        >
          Continue in Portrait anyway
        </button>
      </div>
    </div>
  );
};
