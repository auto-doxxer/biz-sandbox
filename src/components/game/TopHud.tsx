import React, { useEffect, useState } from 'react';
import { BookOpen, Coffee, Heart, History, Star, Volume2, VolumeX, Wallet } from 'lucide-react';
import { soundEngine } from '../../engine/soundEngine.ts';

interface TopHudProps {
  month: number;
  dateLabel: string;
  cash: number;
  reputation: number;
  parentsTrust: number;
  runNumber: number;
  memoriesCount: number;
  onOpenLedger: () => void;
  onOpenMemories: () => void;
}

/**
 * Calm dark-espresso Top HUD bar matching Figma v4.
 * Keeps key numbers scannable without intimidating spreadsheet clutter.
 */
export const TopHud: React.FC<TopHudProps> = ({
  month,
  dateLabel,
  cash,
  reputation,
  parentsTrust,
  runNumber,
  memoriesCount,
  onOpenLedger,
  onOpenMemories,
}) => {
  const lowCash = cash < 8000;
  const lowRep = reputation < 40;
  const lowTrust = parentsTrust < 35;

  const [muted, setMuted] = useState(() => soundEngine.isMuted());

  useEffect(() => soundEngine.subscribe(setMuted), []);

  return (
    <header className="compact-hud relative z-30 flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 border-b border-[#4A3222] bg-[#2B1B12] px-3 sm:px-4 py-2 text-[#FFFBF5] shadow-md">
      {/* Left: Brand + Month */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#D46A28] text-white shadow">
            <Coffee className="h-4 w-4" />
          </div>
          <div>
            <p className="font-serif-cozy text-sm font-bold leading-none text-[#FFFBF5]">
              Morning Pour
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-[#D5BEA8]">
              Learner Mode {runNumber > 1 ? `· Loop #${runNumber}` : ''}
            </p>
          </div>
        </div>

        <div className="hidden sm:block h-6 w-px bg-[#4E3628]" />

        <div className="rounded-xl border border-[#543B2B] bg-[#3B261B] px-3 py-1">
          <span className="font-mono-cozy text-xs font-bold text-[#F5C16C]">
            Month {month}/24
          </span>
          <span className="mx-1.5 text-[#8A6D5A]">·</span>
          <span className="text-xs font-semibold text-[#F7ECE0]">{dateLabel}</span>
        </div>
      </div>

      {/* Center: Vital 3 pills */}
      <div className="flex flex-wrap items-center gap-2">
        <div
          className={`flex items-center gap-1.5 rounded-xl border px-3 py-1 ${
            lowCash
              ? 'border-[#C44536] bg-[#4C201C] text-[#FFD4CE]'
              : 'border-[#3A5A47] bg-[#1F3A2B] text-[#D8F3E3]'
          }`}
        >
          <Wallet className="h-3.5 w-3.5 shrink-0" />
          <span className="text-[11px] font-medium opacity-80">Cash</span>
          <span className="font-mono-cozy text-xs font-bold">
            ${cash.toLocaleString()}
          </span>
        </div>

        <div
          className={`flex items-center gap-1.5 rounded-xl border px-3 py-1 ${
            lowRep
              ? 'border-[#C44536] bg-[#4C201C] text-[#FFD4CE]'
              : 'border-[#543B2B] bg-[#3B261B] text-[#F9E8D2]'
          }`}
        >
          <Star className="h-3.5 w-3.5 shrink-0 text-[#E69F35]" />
          <span className="text-[11px] font-medium opacity-80">Rep</span>
          <span className="font-mono-cozy text-xs font-bold">{reputation}</span>
        </div>

        <div
          className={`flex items-center gap-1.5 rounded-xl border px-3 py-1 ${
            lowTrust
              ? 'border-[#C44536] bg-[#4C201C] text-[#FFD4CE]'
              : 'border-[#543B2B] bg-[#3B261B] text-[#F9E8D2]'
          }`}
        >
          <Heart className="h-3.5 w-3.5 shrink-0 text-[#E07A6B]" />
          <span className="text-[11px] font-medium opacity-80">Trust</span>
          <span className="font-mono-cozy text-xs font-bold">{parentsTrust}</span>
        </div>
      </div>

      {/* Right: Mute + Memories + Shop Ledger & FRED */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onMouseEnter={() => soundEngine.playHover()}
          onClick={() => soundEngine.toggleMute()}
          className="inline-flex items-center justify-center rounded-xl border border-[#5B4131] bg-[#3B261B] p-1.5 text-[#EAD9C7] transition hover:border-[#E69F35] hover:text-white"
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          title={muted ? 'Unmute audio' : 'Mute audio'}
        >
          {muted ? (
            <VolumeX className="h-4 w-4 text-[#E07A6B]" />
          ) : (
            <Volume2 className="h-4 w-4 text-[#8FD4B0]" />
          )}
        </button>

        <button
          type="button"
          onMouseEnter={() => soundEngine.playHover()}
          onClick={() => {
            soundEngine.playClick();
            onOpenMemories();
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#5B4131] bg-[#3B261B] px-3 py-1.5 text-xs font-semibold text-[#EAD9C7] transition hover:border-[#E69F35] hover:text-white"
        >
          <History className="h-3.5 w-3.5 text-[#E69F35]" />
          <span className="hidden md:inline">Memories</span>
          <span className="rounded-full bg-[#573B2A] px-1.5 py-0.2 font-mono-cozy text-[10px] font-bold text-[#F5C16C]">
            {memoriesCount}
          </span>
        </button>

        <button
          type="button"
          onMouseEnter={() => soundEngine.playHover()}
          onClick={() => {
            soundEngine.playClick();
            onOpenLedger();
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#D46A28]/70 bg-[#D46A28]/20 px-3 py-1.5 text-xs font-bold text-[#FBE3CB] transition hover:bg-[#D46A28] hover:text-white"
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span>Shop Ledger &amp; FRED</span>
        </button>
      </div>
    </header>
  );
};
