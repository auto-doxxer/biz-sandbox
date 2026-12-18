import React, { useMemo, useState } from 'react';
import { Calculator, CheckCircle2, GraduationCap, Sparkles } from 'lucide-react';
import { shuffleDeterministic } from '../../engine/learnerEngine.ts';
import { soundEngine } from '../../engine/soundEngine.ts';
import type { NapkinMathChallenge } from '../../types/story.ts';
import { AutoFitBox } from './AutoFitBox.tsx';
import { CharacterAvatar } from './CharacterPortraits.tsx';

interface NapkinMathModalProps {
  month: number;
  runNumber: number;
  challenge: NapkinMathChallenge;
  completed: boolean;
  feedback?: string;
  halePrice: number;
  hasDecisionAfter: boolean;
  onSubmitAnswer: (optionId: string) => void;
  onContinue: () => void;
}

function cleanHaleIntro(raw: string): string {
  return raw.replace(/^Hale:\s*["“]?/i, '').replace(/["”]$/, '');
}

/**
 * Screen 07 — Constant-Size 2-Column Napkin Math & Hale's Quiz modal.
 * Answering swaps the left-lower slot cleanly into Hale's Verdict + Continue button,
 * so the modal NEVER jumps or shrinks in size after clicking an option!
 */
export const NapkinMathModal: React.FC<NapkinMathModalProps> = ({
  month,
  runNumber,
  challenge,
  completed,
  feedback,
  halePrice,
  hasDecisionAfter,
  onSubmitAnswer,
  onContinue,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const isNapkin = challenge.type === 'napkin';

  const shuffledOptions = useMemo(
    () =>
      shuffleDeterministic(
        challenge.options,
        month * 4999 + runNumber * 1013 + (isNapkin ? 71 : 193),
      ),
    [challenge.options, month, runNumber, isNapkin],
  );

  const handlePick = (id: string) => {
    if (completed) return;
    setSelectedId(id);
    const chosen = challenge.options.find((o) => o.id === id);
    if (chosen?.correct || chosen?.halfCorrect) {
      soundEngine.playCorrect();
    } else {
      soundEngine.playWrong();
    }
    onSubmitAnswer(id);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C120C]/78 p-2 sm:p-4 backdrop-blur-sm">
      <AutoFitBox padding={10} className="w-[min(96vw,880px)]">
        <div
          className={`animate-modal-pop flex w-full flex-col overflow-hidden rounded-3xl border-[3px] shadow-2xl ${
            isNapkin
              ? 'border-[#B88C5A] bg-[#F5E6CC]'
              : 'border-[#6B442A] bg-[#FFFBF5]'
          }`}
        >
          {/* Compact Header */}
          <div
            className={`flex items-center justify-between px-5 py-3 ${
              isNapkin
                ? 'border-b-2 border-dashed border-[#C7A175] bg-[#EDD7B2] text-[#3B2516]'
                : 'bg-[#472D1E] text-white'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {isNapkin ? (
                <Calculator className="h-5 w-5 shrink-0 text-[#8C4D1E]" />
              ) : (
                <GraduationCap className="h-5 w-5 shrink-0 text-[#F5C16C]" />
              )}
              <div>
                <p className="text-[10px] font-extrabold tracking-widest uppercase opacity-80">
                  {isNapkin
                    ? 'Coffee Shop Napkin Math · Quick Back-of-Napkin Check'
                    : 'Hale’s Pop Quiz · Earn -$50 Off Hale’s Advice Fee'}
                </p>
                <h2 className="text-base sm:text-lg font-extrabold tracking-tight leading-tight">
                  {challenge.title}
                </h2>
              </div>
            </div>

            {!isNapkin && (
              <span className="rounded-full bg-white/15 px-3 py-1 font-mono-cozy text-xs font-bold text-[#F5C16C]">
                Hale Fee: ${halePrice}
              </span>
            )}
          </div>

          {/* Constant-Height 2-Column Grid — Zero size shift before/after answering! */}
          <div className="grid grid-cols-1 gap-4 p-4 sm:p-5 md:grid-cols-2">
            {/* Left Column: Hale + Napkin/Info (swaps smoothly to Verdict + Continue upon answer) */}
            <div className="flex flex-col justify-between gap-3">
              <div className="flex items-start gap-3">
                <CharacterAvatar character="hale" size={60} />
                <div className="flex-1 rounded-2xl border border-[#DEC9AD] bg-[#FFFBF5] p-3 shadow-sm">
                  <p className="text-[10px] font-extrabold tracking-wider text-[#6B442A] uppercase">
                    Hale
                  </p>
                  <p className="mt-0.5 text-xs sm:text-sm leading-snug font-medium text-[#2B1B12]">
                    “{cleanHaleIntro(challenge.introLine)}”
                  </p>
                </div>
              </div>

              {/* Fixed-slot lower-left panel: swaps smoothly in place so modal height NEVER changes! */}
              {completed ? (
                <div className="animate-modal-pop flex flex-1 flex-col justify-between rounded-2xl border-2 border-[#2F7D57]/45 bg-[#F2FAF5] p-4 shadow-sm">
                  <div>
                    <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#2F7D57] uppercase">
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Hale’s Verdict · {challenge.conceptName}</span>
                    </div>
                    <p className="mt-2 text-xs sm:text-sm leading-relaxed font-semibold text-[#1F3F2E]">
                      “{feedback}”
                    </p>
                  </div>

                  <button
                    type="button"
                    onMouseEnter={() => soundEngine.playHover()}
                    onClick={() => {
                      soundEngine.playClick();
                      onContinue();
                    }}
                    className="mt-3 w-full rounded-xl bg-[#2B1B12] px-4 py-2.5 text-xs sm:text-sm font-extrabold text-white shadow transition hover:bg-[#472D1E]"
                  >
                    {hasDecisionAfter
                      ? 'Continue to This Month’s Decision →'
                      : 'Wrap Up Routine Month →'}
                  </button>
                </div>
              ) : isNapkin && (challenge.formula || challenge.facts) ? (
                <div className="flex flex-1 flex-col justify-between rounded-2xl border-2 border-dashed border-[#B88C5A] bg-[#FBF2E1] p-3.5 shadow-inner">
                  <div>
                    {challenge.formula && (
                      <p className="font-hand-cozy text-lg sm:text-xl leading-tight font-bold text-[#5C3A21]">
                        Formula: {challenge.formula}
                      </p>
                    )}
                    {challenge.facts && (
                      <div className="mt-2 space-y-1.5">
                        {challenge.facts.map((f) => (
                          <div
                            key={f.label}
                            className="flex items-center justify-between gap-2 rounded-lg bg-white/85 px-2.5 py-1 text-xs"
                          >
                            <span className="font-medium text-[#6B5140]">{f.label}</span>
                            <span className="font-mono-cozy font-bold text-[#2B1B12]">{f.value}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  {challenge.jakeDistractor && (
                    <div className="mt-2.5 flex items-center gap-2 rounded-xl border border-[#ECC6A1] bg-[#FDF6EE] px-2.5 py-1.5 text-[11px] leading-snug text-[#8C451A]">
                      <CharacterAvatar character="jake" size={32} />
                      <p>
                        <strong>Jake leans over:</strong> “{challenge.jakeDistractor}”
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-1 flex-col justify-center rounded-2xl border border-[#EADBC7] bg-[#FAF3E8] p-4 text-xs leading-relaxed text-[#6B5140]">
                  <p className="font-extrabold text-[#472D1E]">Why Hale’s Quiz Matters</p>
                  <p className="mt-1.5">
                    Every quiz you ace permanently reduces Hale’s deep advice fee by{' '}
                    <strong className="text-[#2F7D57]">$50</strong> (down to a minimum of $50) and
                    boosts your final CEO Decision Quality score.
                  </p>
                </div>
              )}
            </div>

            {/* Right Column: Question + Shuffled Choices (Height stays 100% constant!) */}
            <div className="flex flex-col justify-center">
              <p className="text-sm sm:text-base font-extrabold leading-snug tracking-tight text-[#2B1B12]">
                {challenge.question}
              </p>

              <div className="mt-3 space-y-2.5">
                {shuffledOptions.map((opt) => {
                  const isPicked = selectedId === opt.id;
                  let btnStyle =
                    'border-[#DFCBB1] bg-white hover:-translate-y-0.5 hover:border-[#D46A28] hover:bg-[#FFF8EF] hover:shadow-md text-[#2B1B12]';
                  if (completed) {
                    if (opt.correct) {
                      btnStyle = 'border-[#2F7D57] bg-[#EAF7F0] text-[#1D5137]';
                    } else if (isPicked && !opt.correct) {
                      btnStyle = 'border-[#C44536] bg-[#FCECE9] text-[#8E2A1F]';
                    } else {
                      btnStyle = 'border-[#E6D9C7] bg-white/60 text-[#8A7565] opacity-70';
                    }
                  }

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={completed}
                      onMouseEnter={() => {
                        if (!completed) soundEngine.playHover();
                      }}
                      onClick={() => handlePick(opt.id)}
                      className={`flex w-full items-center justify-between gap-2.5 rounded-xl border-2 px-3.5 py-2.5 text-left transition-all ${btnStyle}`}
                    >
                      <div>
                        <p className="text-xs sm:text-sm font-bold leading-snug">{opt.label}</p>
                        {opt.sublabel && (
                          <p className="mt-0.5 text-[11px] opacity-80">{opt.sublabel}</p>
                        )}
                      </div>
                      {completed && opt.correct && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2F7D57]" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </AutoFitBox>
    </div>
  );
};
