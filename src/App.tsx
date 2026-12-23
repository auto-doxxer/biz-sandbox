import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Coins,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { GLOSSARY_TERMS } from './data/storyScript.ts';
import { soundEngine } from './engine/soundEngine.ts';
import type { CafeAmbienceType } from './engine/soundEngine.ts';
import {
  advanceToNextMonth,
  applyMonthlyDecision,
  createLearnerState,
  getActiveDialogue,
  getActiveMonthScript,
  getActivePhoneCheckIn,
  getMacroMonth,
  getShuffledChoices,
  JAKE_ADVICE_PRICE,
  markTvOpened,
  openLetterFromTitle,
  payForHaleExplanation,
  payForJakeTake,
  settleRoutineMonth,
  startGameFromOpening,
  startLearnerNextLoop,
  submitChallengeAnswer,
  submitPhoneAnswer,
} from './engine/learnerEngine.ts';
import type {
  DialogueLine,
  DialogueReplyOption,
  LearnerGameState,
} from './types/story.ts';
import {
  CafeSceneBackground,
  CHARACTER_META,
  CharacterStagePortrait,
} from './components/game/CharacterPortraits.tsx';
import { TitleScreen } from './components/game/TitleScreen.tsx';
import { OpeningLetter } from './components/game/OpeningLetter.tsx';
import { TopHud } from './components/game/TopHud.tsx';
import { MonthTransitionOverlay } from './components/game/MonthTransitionOverlay.tsx';
import { CafeTvModal } from './components/game/CafeTvModal.tsx';
import { DecisionPanel } from './components/game/DecisionPanel.tsx';
import { NapkinMathModal } from './components/game/NapkinMathModal.tsx';
import { PhoneChatModal } from './components/game/PhoneChatModal.tsx';
import { ShopLedgerModal } from './components/game/ShopLedgerModal.tsx';
import { MemoriesModal } from './components/game/MemoriesModal.tsx';
import { EndingView } from './components/game/EndingView.tsx';
import { RotatePhoneOverlay } from './components/game/RotatePhoneOverlay.tsx';
import { ExpertWorkspace } from './components/expert/ExpertWorkspace.tsx';

type ActiveModal =
  | 'none'
  | 'tv'
  | 'tv-from-decision'
  | 'challenge'
  | 'decision'
  | 'phone'
  | 'ledger'
  | 'memories';

type IntroMode = 'none' | 'full' | 'date-only' | 'tv-only';

interface GlossaryExchange {
  lines: DialogueLine[];
  index: number;
  returnToDecision: boolean;
}

export function App() {
  const [activeMode, setActiveMode] = useState<'learner' | 'expert'>('learner');
  const [state, setState] = useState<LearnerGameState>(() => createLearnerState('learner', 1));
  const [modal, setModal] = useState<ActiveModal>('none');

  // Papers, Please-inspired Month Intro + Month 1 Hale TV cue
  const [introMode, setIntroMode] = useState<IntroMode>('none');
  const [tvJustDocked, setTvJustDocked] = useState(false);

  // Live Visual Novel Dialogue Queue (supports dynamic inline replies & followUp lines)
  const [dialogueQueue, setDialogueQueue] = useState<DialogueLine[]>([]);
  const [lineIndex, setLineIndex] = useState(0);
  const [typedChars, setTypedChars] = useState(0);
  const [repliedLineIndices, setRepliedLineIndices] = useState<Record<number, boolean>>({});
  const [m1TvTriggered, setM1TvTriggered] = useState(false);

  // Live Boss -> Hale Q&A exchange when tapping any underlined term on the Café TV (Rev 2)
  const [glossaryExchange, setGlossaryExchange] = useState<GlossaryExchange | null>(null);

  const macro = useMemo(() => getMacroMonth(state.month), [state.month]);
  const script = useMemo(() => getActiveMonthScript(state), [state]);
  const choices = useMemo(() => getShuffledChoices(state, script), [state, script]);
  const phoneCheckIn = useMemo(() => getActivePhoneCheckIn(state), [state]);

  // Reset dialogue queue & trigger month transition whenever a new month starts
  useEffect(() => {
    if (state.phase !== 'playing') return;
    const freshDialogue = getActiveDialogue(state);
    setDialogueQueue(freshDialogue);
    setLineIndex(0);
    setTypedChars(0);
    setRepliedLineIndices({});
    setM1TvTriggered(false);
    setGlossaryExchange(null);
    // Month 1 opens with date stamp ONLY (no big TV yet — Hale turns up the TV in dialogue!)
    setIntroMode(state.month === 1 ? 'date-only' : 'full');
    setTvJustDocked(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.phase, state.month, state.runNumber]);

  const activeLine: DialogueLine | undefined = glossaryExchange
    ? glossaryExchange.lines[glossaryExchange.index]
    : dialogueQueue[Math.min(lineIndex, Math.max(0, dialogueQueue.length - 1))];

  const fullText = activeLine?.text ?? '';
  const isShowingIntro = introMode !== 'none';
  const isDialogueActive =
    state.phase === 'playing' &&
    !isShowingIntro &&
    (Boolean(glossaryExchange) || !state.decisionMadeThisMonth);

  const isTyping = isDialogueActive && Boolean(activeLine) && typedChars < fullText.length;

  // Dynamic BGM switching: Calm lo-fi/jazz normally; Tense during Random Events, Bank Run, or low cash
  useEffect(() => {
    if (activeMode !== 'learner' || state.phase === 'title') return;
    if (state.phase === 'opening' || state.phase === 'ended') {
      soundEngine.setBgm('calm');
      return;
    }
    const isTense = Boolean(script.isRandomEvent) || state.month === 21 || state.cash < 6000;
    soundEngine.setBgm(isTense ? 'tense' : 'calm');
  }, [activeMode, state.phase, state.month, state.cash, script.isRandomEvent]);

  // Typewriter text reveal animation + Undertale-style character voice blips
  useEffect(() => {
    if (!isDialogueActive || !activeLine) return;
    if (typedChars >= fullText.length) return;

    const timer = window.setTimeout(() => {
      const nextChar = fullText[typedChars];
      if (nextChar && /[a-zA-Z0-9]/.test(nextChar)) {
        soundEngine.playCharacterVoice(activeLine.speaker);
      }
      setTypedChars((c) => Math.min(fullText.length, c + 1));
    }, 18);
    return () => window.clearTimeout(timer);
  }, [isDialogueActive, activeLine, typedChars, fullText]);

  useEffect(() => {
    if (!tvJustDocked) return;
    const t = window.setTimeout(() => setTvJustDocked(false), 2300);
    return () => window.clearTimeout(t);
  }, [tvJustDocked]);

  const hasChallengePending = Boolean(script.challenge) && !state.challengeCompletedThisMonth;
  const hasChoices = choices.length > 0;
  const needsDecision = hasChoices && !state.decisionMadeThisMonth;
  const hasPhonePending = Boolean(phoneCheckIn) && !state.phoneCompletedThisMonth;

  // Ring/buzz chime when Mom & Dad's check-in button lights up after settling a month
  useEffect(() => {
    if (state.phase === 'playing' && state.decisionMadeThisMonth && hasPhonePending) {
      soundEngine.playPhoneBuzz();
    }
  }, [state.phase, state.decisionMadeThisMonth, hasPhonePending]);

  const latestRecord =
    state.history.length > 0 && state.history[state.history.length - 1].month === state.month
      ? state.history[state.history.length - 1]
      : null;

  // Expert Sandbox Mode (Full manual operational & financial simulation)
  if (activeMode === 'expert') {
    return (
      <>
        <RotatePhoneOverlay />
        <ExpertWorkspace
          onExitToTitle={() => {
            setActiveMode('learner');
            setModal('none');
            setState(createLearnerState('learner', 1));
          }}
        />
      </>
    );
  }

  // Screen 00 — Title Screen
  if (state.phase === 'title') {
    return (
      <>
        <RotatePhoneOverlay />
        <TitleScreen
          onStart={() => setState((prev) => openLetterFromTitle(prev))}
          onStartExpert={() => setActiveMode('expert')}
        />
      </>
    );
  }

  // Screen 01 — Opening Letter
  if (state.phase === 'opening') {
    return (
      <>
        <RotatePhoneOverlay />
        <OpeningLetter
          runNumber={state.runNumber}
          onStart={() => setState((prev) => startGameFromOpening(prev))}
          onSelectExpert={() => setActiveMode('expert')}
        />
      </>
    );
  }

  // Screen 10 — Ending & Time Loop
  if (state.phase === 'ended') {
    return (
      <>
        <RotatePhoneOverlay />
        <EndingView
          state={state}
          onOpenLedger={() => setModal('ledger')}
          onStartNextLoop={() => {
            setModal('none');
            setState((prev) => startLearnerNextLoop(prev));
          }}
        />
        {modal === 'ledger' && (
          <ShopLedgerModal state={state} onClose={() => setModal('none')} />
        )}
      </>
    );
  }

  const triggerEndOfDialogueStep = () => {
    if (hasChallengePending) {
      setModal('challenge');
    } else if (needsDecision) {
      setModal('decision');
    } else if (!state.decisionMadeThisMonth) {
      // Quiz-only routine month with no separate decision card
      setState((prev) => settleRoutineMonth(prev));
    }
  };

  /**
   * Rev 2: Tapping any underlined technical term on the Café TV closes the TV
   * and plays a live Boss -> Hale Q&A exchange right inside the Visual Novel dialogue box!
   */
  const handleAskTermFromTv = (termId: string, returnToDecision = false) => {
    const term = GLOSSARY_TERMS[termId] ?? GLOSSARY_TERMS.arabica;
    setIntroMode('none');
    setModal('none');
    setTvJustDocked(true);
    setState((prev) => markTvOpened(prev));
    setGlossaryExchange({
      lines: [
        {
          speaker: 'boss',
          stageDirection: 'glancing up at the Café TV and asking Hale',
          text: term.bossQuestion,
        },
        {
          speaker: 'hale',
          stageDirection: 'answering calmly from his counter stool · Free Definition',
          text: term.haleDefinition,
        },
      ],
      index: 0,
      returnToDecision,
    });
    setTypedChars(0);
  };

  const hasPendingReplies =
    !glossaryExchange &&
    Boolean(activeLine?.replies && activeLine.replies.length > 0) &&
    !repliedLineIndices[lineIndex];

  const handleAdvanceOrReveal = () => {
    if (!activeLine) return;

    // If still typing, finish typing the current line immediately
    if (typedChars < fullText.length) {
      setTypedChars(fullText.length);
      return;
    }

    // Handle active Boss -> Hale TV glossary interruption first
    if (glossaryExchange) {
      if (glossaryExchange.index < glossaryExchange.lines.length - 1) {
        setGlossaryExchange({
          ...glossaryExchange,
          index: glossaryExchange.index + 1,
        });
        setTypedChars(0);
      } else {
        const shouldReturnDecision = glossaryExchange.returnToDecision;
        setGlossaryExchange(null);
        setTypedChars(0);
        if (shouldReturnDecision) {
          setModal('decision');
        }
      }
      return;
    }

    if (hasPendingReplies) return;

    // Rev 1: Month 1 Hale says "Double espresso. And turn up the TV." -> pop up Morning Café TV!
    if (activeLine.triggerTvOverlay && !m1TvTriggered) {
      setM1TvTriggered(true);
      setIntroMode('tv-only');
      if (lineIndex < dialogueQueue.length - 1) {
        setLineIndex((i) => i + 1);
        setTypedChars(0);
      }
      return;
    }

    if (lineIndex < dialogueQueue.length - 1) {
      setLineIndex((i) => i + 1);
      setTypedChars(0);
    } else {
      triggerEndOfDialogueStep();
    }
  };

  const handleSelectDialogueReply = (reply: DialogueReplyOption) => {
    if (reply.action === 'pay-hale') {
      if (state.cash < state.halePrice) return;
      soundEngine.playCoinSpend();
      setState((prev) => payForHaleExplanation(prev));
    } else if (reply.action === 'pay-jake') {
      if (state.cash < JAKE_ADVICE_PRICE) return;
      soundEngine.playCoinSpend();
      setState((prev) => payForJakeTake(prev));
    } else {
      soundEngine.playClick();
    }

    setRepliedLineIndices((prev) => ({ ...prev, [lineIndex]: true }));

    const followUps = reply.followUp ?? [];
    if (followUps.length > 0) {
      const nextQueue = [
        ...dialogueQueue.slice(0, lineIndex + 1),
        ...followUps,
        ...dialogueQueue.slice(lineIndex + 1),
      ];
      setDialogueQueue(nextQueue);
      setLineIndex(lineIndex + 1);
      setTypedChars(0);
    } else if (lineIndex < dialogueQueue.length - 1) {
      setLineIndex(lineIndex + 1);
      setTypedChars(0);
    } else {
      triggerEndOfDialogueStep();
    }
  };

  const handleOpenTv = () => {
    soundEngine.playTvOn();
    setState((prev) => markTvOpened(prev));
    setModal('tv');
  };

  const handleSelectChoice = (choiceId: string) => {
    const picked = choices.find((c) => c.id === choiceId);
    const nextState = applyMonthlyDecision(state, choiceId);
    const cashDelta = nextState.cash - state.cash;

    if (picked?.quality === 'trap') {
      soundEngine.playWrong();
    } else if (picked?.quality === 'correct') {
      soundEngine.playCorrect();
      window.setTimeout(() => {
        if (cashDelta >= 0) soundEngine.playCoinGain();
        else soundEngine.playCoinSpend();
      }, 170);
    } else if (cashDelta >= 0) {
      soundEngine.playCoinGain();
    } else {
      soundEngine.playCoinSpend();
    }

    setState(nextState);
    setModal('none');
  };

  const handleChallengeContinue = () => {
    setModal('none');
    if (hasChoices && !state.decisionMadeThisMonth) {
      setModal('decision');
    } else if (!hasChoices && !state.decisionMadeThisMonth) {
      // Quiz-only routine month (M2, M10, M14, M20) — settle directly with coin +/- SFX!
      const nextState = settleRoutineMonth(state);
      if (nextState.cash >= state.cash) {
        soundEngine.playCoinGain();
      } else {
        soundEngine.playCoinSpend();
      }
      setState(nextState);
    }
  };

  const handleNextMonthOrCall = () => {
    soundEngine.playClick();
    if (hasPhonePending) {
      setModal('phone');
      return;
    }
    setState((prev) => advanceToNextMonth(prev));
  };

  const visibleText = fullText.slice(0, typedChars);
  const isLastLine = !glossaryExchange && lineIndex >= dialogueQueue.length - 1;
  const activeSpeakerMeta = activeLine
    ? CHARACTER_META[activeLine.speaker]
    : CHARACTER_META.maya;

  const getMonthOpeningAmbience = (): CafeAmbienceType => {
    const hasCustomerEntry = dialogueQueue.some(
      (line) =>
        line.speaker === 'rosa' ||
        line.speaker === 'dev' ||
        /bursting|walking in/i.test(line.stageDirection ?? ''),
    );
    if (hasCustomerEntry) return 'door-chime';
    return state.month % 2 === 0 ? 'espresso-brew' : 'cup-clink';
  };

  return (
    <div className="flex h-[100dvh] w-screen flex-col overflow-hidden bg-[#F4E7D3] text-[#2B1B12]">
      <RotatePhoneOverlay />
      {/* Calm Top HUD */}
      <TopHud
        month={state.month}
        dateLabel={macro.dateLabel}
        cash={state.cash}
        reputation={state.reputation}
        parentsTrust={state.parentsTrust}
        runNumber={state.runNumber}
        memoriesCount={state.memories.length}
        onOpenLedger={() => setModal('ledger')}
        onOpenMemories={() => setModal('memories')}
        onGoHome={() => {
          setModal('none');
          setIntroMode('none');
          setGlossaryExchange(null);
          setState(createLearnerState('learner', 1));
        }}
      />

      {/* Main Cozy Cafe Stage — Strictly locked to viewport (ZERO scrollbars!) */}
      <main className="relative flex flex-1 flex-col justify-end overflow-hidden px-4 pt-2 pb-3 sm:px-6">
        {/* Master Cafe Background with live Menu Board & z-30 Always-Clickable Wall TV */}
        <CafeSceneBackground
          menuPrices={state.menuPrices}
          tvHeadline={script.tvHeadline}
          tvUnread={!state.tvOpenedThisMonth}
          tvJustDocked={tvJustDocked}
          onOpenTv={handleOpenTv}
        />

        {/* CENTER STAGE: Flexes cleanly above the dialogue box on both PC & Mobile (bounded by min-h-0 so head never clips TopHud!) */}
        <div className="pointer-events-none relative z-10 -mb-5 [@media(max-height:540px)]:-mb-3 flex min-h-0 flex-1 items-end justify-center">
          {(Boolean(glossaryExchange) || !state.decisionMadeThisMonth) && activeLine && (
            <CharacterStagePortrait
              character={activeLine.speaker}
              isTalking={isTyping}
              stageDirection={activeLine.stageDirection}
            />
          )}

          {!glossaryExchange && state.decisionMadeThisMonth && (
            <CharacterStagePortrait
              character="maya"
              isTalking={false}
              stageDirection={
                hasPhonePending
                  ? 'pointing at your buzzing phone'
                  : 'closing the register for the month'
              }
            />
          )}
        </div>

        {/* BOTTOM STAGE: Interactive Visual Novel Textbox OR Post-Decision Recap + Single Action Button */}
        <div className="pointer-events-auto relative z-20 mx-auto w-full max-w-4xl">
          {(Boolean(glossaryExchange) || !state.decisionMadeThisMonth) && activeLine ? (
            <div>
              {/* Visual Novel Typewriter Dialogue Box — Replies live cleanly INSIDE bottom area so character & nameplate are NEVER covered! */}
              <div
                role="button"
                tabIndex={0}
                onClick={handleAdvanceOrReveal}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleAdvanceOrReveal();
                  }
                }}
                className={`compact-dialogue-box relative cursor-pointer rounded-3xl [@media(max-height:540px)]:rounded-2xl border-2 px-5 pt-5 pb-4 shadow-[0_18px_40px_rgba(43,27,18,0.22)] backdrop-blur-sm transition focus:outline-none ${
                  glossaryExchange
                    ? 'border-[#2C7A8C] bg-[#F5FBFD]/98 hover:border-[#1E5D6B]'
                    : 'border-[#DFCBB1] bg-[#FFFBF5]/97 hover:border-[#C7A078]'
                }`}
              >
                {/* Floating Speaker Nameplate perched on top-left border of dialogue box */}
                <div className="absolute -top-3.5 [@media(max-height:540px)]:-top-2.5 left-5 flex items-center gap-2">
                  <span
                    style={{ backgroundColor: activeSpeakerMeta.border }}
                    className="rounded-full px-3.5 py-1 [@media(max-height:540px)]:px-2.5 [@media(max-height:540px)]:py-0.5 text-xs [@media(max-height:540px)]:text-[10px] font-extrabold tracking-wide text-white shadow-md"
                  >
                    {activeSpeakerMeta.name}{' '}
                    <span className="font-medium opacity-85">· {activeSpeakerMeta.role}</span>
                  </span>
                  {activeLine.stageDirection && (
                    <span className="hidden sm:inline-block [@media(max-height:540px)]:hidden rounded-full border border-[#E2D0B8] bg-[#FFFBF5] px-2.5 py-0.5 text-[11px] font-medium italic text-[#6B5140] shadow-sm">
                      ({activeLine.stageDirection})
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-extrabold tracking-wider uppercase ${
                        glossaryExchange ? 'text-[#2C7A8C]' : 'text-[#A66B3C]'
                      }`}
                    >
                      {glossaryExchange ? 'Café TV Glossary · Free Q&A' : script.title}
                    </span>
                    {!glossaryExchange && script.isRandomEvent && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#FCE8E6] px-2 py-0.5 text-[10px] font-extrabold text-[#A93226]">
                        <AlertTriangle className="h-3 w-3" />
                        RANDOM EVENT
                      </span>
                    )}
                  </div>
                  <span className="font-mono-cozy text-[11px] font-bold text-[#8A6D5A]">
                    ·{' '}
                    {glossaryExchange
                      ? `Q&A ${glossaryExchange.index + 1}/${glossaryExchange.lines.length}`
                      : `${lineIndex + 1}/${dialogueQueue.length}`}
                  </span>
                </div>

                {/* Typewriter Text */}
                <p className="compact-dialogue-text mt-2 [@media(max-height:540px)]:mt-1 min-h-[3.0rem] text-base sm:text-lg leading-relaxed font-semibold text-[#2B1B12]">
                  “{visibleText}”
                  {isTyping && (
                    <span className="ml-0.5 inline-block h-4 w-1.5 animate-pulse rounded-sm bg-[#D46A28] align-middle" />
                  )}
                </p>

                {/* Inline Replies INSIDE Bottom of Dialogue Box (FREE badge ONLY shown when paid advisor options are present!) */}
                {!isTyping && hasPendingReplies && activeLine.replies ? (() => {
                  const hasPaidOption = activeLine.replies.some(
                    (r) => r.action === 'pay-hale' || r.action === 'pay-jake',
                  );
                  return (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="animate-modal-pop mt-3 [@media(max-height:540px)]:mt-1.5 flex flex-col gap-2 border-t border-[#EFE3D3] pt-3 [@media(max-height:540px)]:flex-row [@media(max-height:540px)]:flex-nowrap [@media(max-height:540px)]:gap-1.5 [@media(max-height:540px)]:pt-2 sm:flex-row"
                    >
                      {activeLine.replies.map((reply) => {
                        const isHalePay = reply.action === 'pay-hale';
                        const isJakePay = reply.action === 'pay-jake';
                        const cost = isHalePay
                          ? state.halePrice
                          : isJakePay
                            ? JAKE_ADVICE_PRICE
                            : 0;
                        const cantAfford = cost > 0 && state.cash < cost;

                        return (
                          <button
                            key={reply.id}
                            type="button"
                            disabled={cantAfford}
                            onMouseEnter={() => {
                              if (!cantAfford) soundEngine.playHover();
                            }}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSelectDialogueReply(reply);
                            }}
                            className={`group flex flex-1 min-w-0 flex-col rounded-xl border-2 px-3.5 py-2 text-left transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-45 [@media(max-height:540px)]:px-2.5 [@media(max-height:540px)]:py-1.5 ${
                              isHalePay
                                ? 'border-[#6B442A]/70 bg-[#FAF2E6] hover:border-[#6B442A] hover:bg-[#F5E7D3]'
                                : isJakePay
                                  ? 'border-[#D46A28]/70 bg-[#FDF3E8] hover:border-[#D46A28] hover:bg-[#FCE8D4]'
                                  : 'border-[#E2D0B8] bg-white hover:border-[#2F7D57] hover:bg-[#F2FAF5]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="text-xs sm:text-[13px] font-extrabold leading-snug text-[#2B1B12] [@media(max-height:540px)]:line-clamp-1 [@media(max-height:540px)]:text-[11px]">
                                {reply.label}
                              </span>
                              {cost > 0 ? (
                                <span
                                  className={`inline-flex shrink-0 items-center gap-0.5 rounded-full px-2 py-0.5 font-mono-cozy text-[10px] font-extrabold text-white [@media(max-height:540px)]:px-1.5 [@media(max-height:540px)]:text-[9px] ${
                                    isHalePay ? 'bg-[#6B442A]' : 'bg-[#D46A28]'
                                  }`}
                                >
                                  <Coins className="h-2.5 w-2.5" />
                                  ${cost}
                                </span>
                              ) : hasPaidOption ? (
                                <span className="shrink-0 rounded-full bg-[#E6F4EC] px-2 py-0.5 text-[10px] font-extrabold text-[#1F5C3F] [@media(max-height:540px)]:px-1.5 [@media(max-height:540px)]:text-[9px]">
                                  FREE
                                </span>
                              ) : null}
                            </div>
                            {reply.description && (
                              <span className="mt-0.5 line-clamp-1 text-[11px] font-medium text-[#6B5140] [@media(max-height:540px)]:hidden">
                                {reply.description}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  );
                })() : (
                  /* Prompt Footer (shown when no reply buttons are active) */
                  <div className="mt-2 [@media(max-height:540px)]:mt-1 flex items-center justify-between [@media(max-height:540px)]:justify-end text-xs">
                    <span className="text-[11px] font-medium text-[#8A6D5A] [@media(max-height:540px)]:hidden">
                      {isTyping
                        ? 'Click to finish line...'
                        : glossaryExchange
                          ? glossaryExchange.index === 0
                            ? 'Click for Hale’s explanation'
                            : 'Click to return to the shop'
                          : activeLine.triggerTvOverlay && !m1TvTriggered
                            ? 'Click to turn up the Café TV'
                            : isLastLine
                              ? hasChallengePending
                                ? 'Conversation done — click for Hale’s challenge'
                                : 'Conversation done — click to make this month’s call'
                              : 'Click anywhere on box to continue'}
                    </span>

                    <span className="inline-flex items-center gap-1 rounded-xl bg-[#2B1B12] px-3.5 py-1 text-xs font-bold text-white">
                      {isTyping ? (
                        <span>Skip</span>
                      ) : glossaryExchange ? (
                        <span>
                          {glossaryExchange.index === 0 ? 'Hear Hale ▸' : 'Got it ✓'}
                        </span>
                      ) : activeLine.triggerTvOverlay && !m1TvTriggered ? (
                        <span>Turn Up TV ▸</span>
                      ) : isLastLine ? (
                        <>
                          <Sparkles className="h-3.5 w-3.5 text-[#F5C16C]" />
                          <span>{hasChallengePending ? 'Start Challenge' : 'Make Call'}</span>
                        </>
                      ) : (
                        <>
                          <span>Next</span>
                          <ChevronRight className="h-3.5 w-3.5" />
                        </>
                      )}
                    </span>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Post-Decision / Routine Month Outcome Card + Single Bottom Action Button */
            <div className="animate-modal-pop space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border-2 border-[#2F7D57] bg-[#FFFBF5]/96 px-5 py-4 shadow-xl backdrop-blur-sm">
                <div className="flex flex-1 items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-[#2F7D57]" />
                  <div>
                    <p className="text-[11px] font-extrabold tracking-wider text-[#2F7D57] uppercase">
                      Month {state.month} Settled · {macro.dateLabel}
                    </p>
                    <p className="mt-0.5 text-sm sm:text-base font-bold text-[#1F3F2E]">
                      {state.lastMonthOutcome}
                    </p>
                  </div>
                </div>

                {latestRecord && (
                  <div className="rounded-2xl border border-[#DFCBB1] bg-[#FAF3E8] px-4 py-2 text-right font-mono-cozy">
                    <p className="text-[10px] font-bold text-[#7A614F] uppercase">Monthly Net</p>
                    <p
                      className={`text-base font-extrabold ${
                        latestRecord.netProfit >= 0 ? 'text-[#2F7D57]' : 'text-[#C44536]'
                      }`}
                    >
                      {latestRecord.netProfit >= 0 ? '+' : '-'}$
                      {Math.abs(latestRecord.netProfit).toLocaleString()}
                    </p>
                  </div>
                )}
              </div>

              <div className="flex justify-center">
                {hasPhonePending ? (
                  <button
                    type="button"
                    onMouseEnter={() => soundEngine.playHover()}
                    onClick={handleNextMonthOrCall}
                    className="animate-call-glow inline-flex items-center gap-3 rounded-2xl border-2 border-[#8AD5AF] bg-[#2F7D57] px-7 py-3.5 text-sm sm:text-base font-extrabold text-white transition hover:scale-[1.03] hover:bg-[#256746]"
                  >
                    <span className="animate-phone-ring flex h-8 w-8 items-center justify-center rounded-full bg-white/20">
                      <Smartphone className="h-5 w-5 text-white" />
                    </span>
                    <div className="text-left">
                      <p className="text-[10px] font-extrabold tracking-widest text-[#C8F5DC] uppercase">
                        Incoming Family Text · Buzzing!
                      </p>
                      <p className="leading-tight">Answer Mom &amp; Dad</p>
                    </div>
                    <span className="rounded-full bg-[#E69F35] px-2.5 py-0.5 text-[10px] font-extrabold text-[#2B1B12]">
                      NEW
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onMouseEnter={() => soundEngine.playHover()}
                    onClick={handleNextMonthOrCall}
                    className="inline-flex items-center gap-2.5 rounded-2xl bg-[#D46A28] px-8 py-3.5 text-sm sm:text-base font-extrabold text-white shadow-xl shadow-[#D46A28]/30 transition hover:-translate-y-0.5 hover:bg-[#B8571C]"
                  >
                    <span>
                      {state.month >= 24
                        ? 'Open Final Shop Valuation'
                        : `Next Month (${state.month + 1}/24)`}
                    </span>
                    <ArrowRight className="h-5 w-5" />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Papers, Please-inspired Monthly Transition & Morning Café TV Docking */}
      {introMode !== 'none' && (
        <MonthTransitionOverlay
          key={`intro-${state.month}-${state.runNumber}-${introMode}`}
          month={state.month}
          runNumber={state.runNumber}
          title={script.title}
          tvHeadline={script.tvHeadline}
          macro={macro}
          isRandomEvent={script.isRandomEvent}
          mode={introMode}
          onAskTerm={(termId) => handleAskTermFromTv(termId, false)}
          onComplete={() => {
            const wasTv = introMode !== 'date-only';
            setIntroMode('none');
            if (wasTv) {
              setTvJustDocked(true);
              setState((prev) => markTvOpened(prev));
            }
            // Play contextual café ambience (door chime / espresso brew / cup clink) as the floor opens!
            if (introMode !== 'tv-only') {
              soundEngine.playCafeAmbience(getMonthOpeningAmbience());
            }
          }}
        />
      )}

      {/* Screen 03 — Cafe TV Broadcast Modal */}
      {(modal === 'tv' || modal === 'tv-from-decision') && (
        <CafeTvModal
          macro={macro}
          tvHeadline={script.tvHeadline}
          onAskTerm={(termId) =>
            handleAskTermFromTv(termId, modal === 'tv-from-decision')
          }
          onClose={() =>
            setModal((prev) => (prev === 'tv-from-decision' ? 'decision' : 'none'))
          }
        />
      )}

      {/* Screen 07 — Compact 2-Column Napkin Math / Hale's Quiz */}
      {modal === 'challenge' && script.challenge && (
        <NapkinMathModal
          month={state.month}
          runNumber={state.runNumber}
          challenge={script.challenge}
          completed={state.challengeCompletedThisMonth}
          feedback={state.challengeFeedback}
          halePrice={state.halePrice}
          hasDecisionAfter={hasChoices}
          onSubmitAnswer={(optId) => setState((prev) => submitChallengeAnswer(prev, optId))}
          onContinue={handleChallengeContinue}
        />
      )}

      {/* Screens 05 & 06 — Auto-Triggered Monthly Decision / Random Event Popup */}
      {modal === 'decision' && (
        <DecisionPanel
          script={script}
          dateLabel={macro.dateLabel}
          choices={choices}
          onSelectChoice={handleSelectChoice}
          onPeekTv={() => {
            setState((prev) => markTvOpened(prev));
            setModal('tv-from-decision');
          }}
        />
      )}

      {/* Screen 08 — Warm Smartphone Chat with Mom & Dad */}
      {modal === 'phone' && phoneCheckIn && (
        <PhoneChatModal
          month={state.month}
          runNumber={state.runNumber}
          phoneCheckIn={phoneCheckIn}
          parentsTrust={state.parentsTrust}
          completed={state.phoneCompletedThisMonth}
          feedback={state.phoneFeedback}
          onSelectReply={(optId) => setState((prev) => submitPhoneAnswer(prev, optId))}
          onContinue={() => {
            setModal('none');
            setState((prev) => (prev.phase === 'ended' ? prev : advanceToNextMonth(prev)));
          }}
        />
      )}

      {/* Screen 09 — 3-Slide Shop Ledger & FRED Data (ZERO Scrollbars!) */}
      {modal === 'ledger' && (
        <ShopLedgerModal state={state} onClose={() => setModal('none')} />
      )}

      {/* Saved Time Loop Memories Carousel (ZERO Scrollbars!) */}
      {modal === 'memories' && (
        <MemoriesModal
          memories={state.memories}
          runNumber={state.runNumber}
          onClose={() => setModal('none')}
        />
      )}
    </div>
  );
}

export default App;
