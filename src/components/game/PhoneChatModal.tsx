import React, { useEffect, useMemo, useState } from 'react';
import { Heart, Send, Smartphone, Wifi } from 'lucide-react';
import { shuffleDeterministic } from '../../engine/learnerEngine.ts';
import { soundEngine } from '../../engine/soundEngine.ts';
import type { PhoneCheckIn } from '../../types/story.ts';
import { AutoFitBox } from './AutoFitBox.tsx';
import { CharacterAvatar } from './CharacterPortraits.tsx';

interface PhoneChatModalProps {
  month: number;
  runNumber: number;
  phoneCheckIn: PhoneCheckIn;
  parentsTrust: number;
  completed: boolean;
  feedback?: string;
  onSelectReply: (optionId: string) => void;
  onContinue: () => void;
}

/**
 * Screen 08 — Warm Smartphone Chat with Mom & Dad (ZERO Scrollbars!).
 * - First check-in (Month 6): displays the left intro card explaining Mom & Dad's $25k stake + Trust meter.
 * - Subsequent check-ins (M9–M24): removes the repetitive left text box and places a sleek,
 *   non-overlapping Parents' Trust bar neatly above the centered smartphone bezel!
 */
export const PhoneChatModal: React.FC<PhoneChatModalProps> = ({
  month,
  runNumber,
  phoneCheckIn,
  parentsTrust,
  completed,
  feedback,
  onSelectReply,
  onContinue,
}) => {
  const [visibleCount, setVisibleCount] = useState(1);
  const [sentText, setSentText] = useState<string | null>(null);
  const [showParentReply, setShowParentReply] = useState(false);

  const isFirstFamilyChat = month === 6;

  const shuffledOptions = useMemo(
    () => shuffleDeterministic(phoneCheckIn.options, month * 6133 + runNumber * 797 + 42),
    [phoneCheckIn.options, month, runNumber],
  );

  useEffect(() => {
    soundEngine.playMessagePop();
  }, [visibleCount]);

  useEffect(() => {
    if (visibleCount >= phoneCheckIn.messages.length) return;
    const t = window.setTimeout(() => {
      setVisibleCount((c) => c + 1);
    }, 500);
    return () => window.clearTimeout(t);
  }, [visibleCount, phoneCheckIn.messages.length]);

  useEffect(() => {
    if (!completed) return;
    const t = window.setTimeout(() => {
      setShowParentReply(true);
      soundEngine.playMessagePop();
    }, 420);
    return () => window.clearTimeout(t);
  }, [completed]);

  const handleReply = (id: string, text: string) => {
    if (completed) return;
    setSentText(text);
    const chosen = phoneCheckIn.options.find((o) => o.id === id);
    if (chosen && chosen.trustDelta > 0) {
      soundEngine.playCorrect();
    } else {
      soundEngine.playWrong();
    }
    onSelectReply(id);
  };

  const isTypingIncoming = visibleCount < phoneCheckIn.messages.length;
  const isTypingReply = completed && !showParentReply;

  const trustBarColor =
    parentsTrust <= 25
      ? 'bg-[#C44536]'
      : parentsTrust >= 70
        ? 'bg-[#2F7D57]'
        : 'bg-[#E69F35]';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C120C]/80 p-2 sm:p-3 backdrop-blur-sm">
      <AutoFitBox padding={8}>
      <div
        className={`animate-modal-pop flex w-full items-center justify-center gap-5 ${
          isFirstFamilyChat ? 'max-w-4xl flex-col md:flex-row md:items-stretch' : 'max-w-md flex-col'
        }`}
      >
        {/* Left Explanatory Card — ONLY on First Family Chat (Month 6) */}
        {isFirstFamilyChat && (
          <div className="hidden md:flex w-72 flex-col justify-between rounded-3xl border-2 border-[#DFCBB1] bg-[#FFFBF5] p-5 shadow-xl">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FCEBE6] px-3 py-1 text-[11px] font-extrabold text-[#A83C2E]">
                <Smartphone className="h-3.5 w-3.5" />
                FIRST FAMILY CHECK-IN
              </div>
              <h2 className="font-serif-cozy mt-3 text-xl font-bold text-[#2B1B12]">
                Mom &amp; Dad Are Texting
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#6B5140]">
                They entrusted you with Rewinomics: Brew 2022 and $25,000. Text back clearly so they know
                you’re on top of the numbers.
              </p>

              <div className="mt-4 flex items-center gap-3">
                <CharacterAvatar character="mom" size={56} />
                <CharacterAvatar character="dad" size={56} />
              </div>
            </div>

            <div className="rounded-2xl border border-[#EADBC7] bg-[#FAF3E8] p-4">
              <div className="flex items-center justify-between text-xs font-bold text-[#2B1B12]">
                <span className="inline-flex items-center gap-1.5">
                  <Heart className="h-4 w-4 text-[#C44536]" />
                  Parents’ Trust
                </span>
                <span className="font-mono-cozy text-base">{parentsTrust} / 100</span>
              </div>
              <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-[#E6D5BE]">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${trustBarColor}`}
                  style={{ width: `${parentsTrust}%` }}
                />
              </div>
              <p className="mt-2 text-[11px] text-[#7A614F]">
                Drop to <strong>10 or below</strong> and they’ll take the keys back!
              </p>
            </div>
          </div>
        )}

        {/* Right / Centered Phone Stack */}
        <div className="flex w-full max-w-[400px] flex-col items-center gap-2.5">
          {/* Sleek Non-Overlapping Trust Bar Above Phone on Subsequent Check-ins (M9–M24) */}
          {!isFirstFamilyChat && (
            <div className="flex w-full items-center gap-3 rounded-2xl border-2 border-[#DFCBB1] bg-[#FFFBF5] px-4 py-2 shadow-lg">
              <Heart className="h-4 w-4 shrink-0 text-[#C44536]" />
              <div className="flex-1">
                <div className="flex items-center justify-between text-[11px] font-extrabold text-[#2B1B12]">
                  <span>Parents’ Trust</span>
                  <span className="font-mono-cozy">{parentsTrust} / 100</span>
                </div>
                <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[#E6D5BE]">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${trustBarColor}`}
                    style={{ width: `${parentsTrust}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Smartphone Bezel — Compact zero-scrollbar layout */}
          <div className="flex w-full flex-col overflow-hidden rounded-[34px] border-[7px] border-[#1F1A18] bg-[#EFEAE2] shadow-[0_24px_60px_rgba(0,0,0,0.45)]">
            {/* Status bar + Dynamic Island */}
            <div className="flex shrink-0 items-center justify-between bg-[#1F1A18] px-5 pt-2 pb-1.5 text-[10px] font-bold text-white">
              <span>9:41</span>
              <div className="h-3.5 w-20 rounded-full bg-black" />
              <div className="flex items-center gap-1">
                <Wifi className="h-3 w-3" />
                <span>5G</span>
              </div>
            </div>

            {/* Chat Header */}
            <div className="flex shrink-0 items-center justify-between border-b border-[#DCD2C4] bg-[#F7F3EC] px-4 py-2">
              <div className="flex items-center gap-2">
                <CharacterAvatar
                  character={phoneCheckIn.caller === 'Mom' ? 'mom' : 'dad'}
                  size={32}
                />
                <div>
                  <p className="text-xs font-extrabold text-[#2B1B12]">
                    Mom &amp; Dad · Family Group
                  </p>
                  <p className="text-[10px] font-semibold text-[#2F7D57]">
                    {isTypingIncoming || isTypingReply
                      ? `${phoneCheckIn.caller} is typing...`
                      : 'Active now'}
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-[#FCEBE6] px-2 py-0.5 font-mono-cozy text-[10px] font-bold text-[#A83C2E]">
                TRUST {parentsTrust}
              </span>
            </div>

            {/* Compact Message Stream — ZERO scrollbars */}
            <div className="space-y-2 overflow-hidden px-3.5 py-2.5">
              {phoneCheckIn.messages.slice(0, visibleCount).map((msg, idx) => (
                <div key={idx} className="animate-modal-pop flex flex-col items-start">
                  <span className="mb-0.5 ml-1 text-[9px] font-bold text-[#7A614F]">
                    {msg.sender}
                  </span>
                  <div className="max-w-[90%] rounded-2xl rounded-tl-sm bg-white px-3 py-1.5 text-[12px] leading-snug text-[#2B1B12] shadow-sm">
                    {msg.text}
                  </div>
                </div>
              ))}

              {isTypingIncoming && (
                <div className="inline-flex items-center gap-1 rounded-2xl bg-white px-3 py-1.5 shadow-sm">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#8A7565] [animation-delay:0ms]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#8A7565] [animation-delay:120ms]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#8A7565] [animation-delay:240ms]" />
                </div>
              )}

              {sentText && (
                <div className="animate-modal-pop flex flex-col items-end">
                  <div className="max-w-[90%] rounded-2xl rounded-tr-sm bg-[#2F7D57] px-3 py-1.5 text-[12px] leading-snug text-white shadow-sm">
                    {sentText}
                  </div>
                </div>
              )}

              {isTypingReply && (
                <div className="inline-flex items-center gap-1 rounded-2xl bg-white px-3 py-1.5 shadow-sm">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#8A7565] [animation-delay:0ms]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#8A7565] [animation-delay:120ms]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#8A7565] [animation-delay:240ms]" />
                </div>
              )}

              {completed && showParentReply && feedback && (
                <div className="animate-modal-pop flex flex-col items-start">
                  <span className="mb-0.5 ml-1 text-[9px] font-bold text-[#7A614F]">
                    {phoneCheckIn.caller}
                  </span>
                  <div className="max-w-[92%] rounded-2xl rounded-tl-sm border border-[#DEC9AD] bg-[#FFFBF5] px-3 py-1.5 text-[12px] leading-snug font-medium text-[#2B1B12] shadow-sm">
                    {feedback}
                  </div>
                </div>
              )}
            </div>

            {/* Tap-to-reply Composer */}
            <div className="shrink-0 border-t border-[#DCD2C4] bg-[#F7F3EC] p-2.5">
              {!completed ? (
                <div className="space-y-1.5">
                  <p className="text-[10px] font-extrabold tracking-wider text-[#7A614F] uppercase">
                    {isTypingIncoming ? 'Reading message...' : 'Tap a reply to send:'}
                  </p>
                  {shuffledOptions.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={isTypingIncoming}
                      onMouseEnter={() => {
                        if (!isTypingIncoming) soundEngine.playHover();
                      }}
                      onClick={() => handleReply(opt.id, opt.text)}
                      className="group flex w-full items-center justify-between gap-2 rounded-xl border border-[#D8C5AD] bg-white px-3 py-1.5 text-left text-[11px] leading-snug font-semibold text-[#2B1B12] shadow-sm transition hover:border-[#2F7D57] hover:bg-[#F2FAF5] disabled:opacity-50"
                    >
                      <span>{opt.text}</span>
                      <Send className="h-3.5 w-3.5 shrink-0 text-[#2F7D57] opacity-70 group-hover:opacity-100" />
                    </button>
                  ))}
                </div>
              ) : (
                <button
                  type="button"
                  disabled={!showParentReply}
                  onClick={onContinue}
                  className="w-full rounded-xl bg-[#2B1B12] px-4 py-2.5 text-xs font-extrabold text-white shadow transition hover:bg-[#472D1E] disabled:opacity-50"
                >
                  Put Phone Away &amp; Continue →
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
      </AutoFitBox>
    </div>
  );
};
