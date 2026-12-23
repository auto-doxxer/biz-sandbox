import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronRight,
  Coffee,
  Coins,
  Croissant,
  Heart,
  HelpCircle,
  Home,
  Landmark,
  Lightbulb,
  Milk,
  Phone,
  Receipt,
  RotateCcw,
  Send,
  Smartphone,
  Sparkles,
  Star,
  Store,
  Users,
  Volume2,
  VolumeX,
  Wallet,
  Wifi,
  X,
} from 'lucide-react';
import { GLOSSARY_TERMS, MONTH_SCRIPTS } from '../../data/storyScript.ts';
import { EXPERT_CONFIG, PRODUCT_ORDER } from '../../engine/expert/config.ts';
import {
  getForcedBeatForMonth,
  getHalePaidDeepTip,
  getMonth1TutorialSteps,
  getQuarterlyParentText,
  getReactiveDialogueForMonth,
} from '../../engine/expert/dialogue.ts';
import type { TutorialChatLine } from '../../engine/expert/dialogue.ts';
import { negotiateWithSupplier } from '../../engine/expert/negotiation.ts';
import {
  buildDraftLeversFromState,
  createInitialExpertState,
  getExpertMacroTable,
  getTotalBeansLbs,
  simulateMonth,
} from '../../engine/expert/engine.ts';
import type {
  ExpertGameState,
  ExpertLevers,
  NegotiationDeal,
  SupplyCategory,
} from '../../engine/expert/types.ts';
import { soundEngine } from '../../engine/soundEngine.ts';
import type { CharacterId } from '../../types/story.ts';
import { AutoFitBox } from '../game/AutoFitBox.tsx';
import { CafeTvModal } from '../game/CafeTvModal.tsx';
import {
  CafeSceneBackground,
  CHARACTER_META,
  CharacterAvatar,
  CharacterStagePortrait,
} from '../game/CharacterPortraits.tsx';
import { CashDrawerModal } from './CashDrawerModal.tsx';
import { ChalkboardModal } from './ChalkboardModal.tsx';
import { ExpertEndingView } from './ExpertEndingView.tsx';
import { ManagementLedgerModal } from './ManagementLedgerModal.tsx';
import { MonthlyReportModal } from './MonthlyReportModal.tsx';
import { SupplierPhoneModal } from './SupplierPhoneModal.tsx';

type ActiveOverlay =
  | 'none'
  | 'report'
  | 'tv'
  | 'chalkboard'
  | 'drawer'
  | 'phone'
  | 'ledger'
  | 'parents'
  | 'tutorial-help';

interface ExpertWorkspaceProps {
  onExitToTitle: () => void;
}

const FLAVOR_PARENT_REPLIES = [
  "Got it! I'm tracking every invoice and watching the TV closely.",
  "Don't worry, Mom & Dad—the café is in good hands.",
];

export const ExpertWorkspace: React.FC<ExpertWorkspaceProps> = ({ onExitToTitle }) => {
  const [state, setState] = useState<ExpertGameState>(() => createInitialExpertState(1));
  const [levers, setLevers] = useState<ExpertLevers>(() =>
    buildDraftLeversFromState(createInitialExpertState(1)),
  );
  const [overlay, setOverlay] = useState<ActiveOverlay>('none');

  // Interactive Month 1 Tutorial (existing steps + Scenes A, B, C, D natural conversations!)
  const [tutorialStepIdx, setTutorialStepIdx] = useState<number>(0);
  const [tutLineIdx, setTutLineIdx] = useState<number>(0);
  const [tutorialDone, setTutorialDone] = useState<boolean>(false);
  const [tutorialSecondaryShown, setTutorialSecondaryShown] = useState<boolean>(false);
  const [pendingTutAdvanceOnClose, setPendingTutAdvanceOnClose] = useState<string | null>(null);
  // Scene A order check & Scene B live Rosa negotiation state
  const [sceneAOrderSnapshot, setSceneAOrderSnapshot] = useState<{
    beans: number;
    milk: number;
    pastry: number;
  } | null>(null);
  const [sceneBRosaPitch, setSceneBRosaPitch] = useState<string>('');
  const [sceneBRosaSending, setSceneBRosaSending] = useState<boolean>(false);
  const [sceneBRosaFollowUp, setSceneBRosaFollowUp] = useState<TutorialChatLine[] | null>(null);

  // Visual Novel Reactive Dialogue + Typewriter Animation + In-Dialogue Café TV Q&A (matches Learner Mode!)
  const [dialogueIdx, setDialogueIdx] = useState<number>(0);
  const [typedChars, setTypedChars] = useState<number>(0);
  const [halePaidTip, setHalePaidTip] = useState<string | null>(null);
  const [glossaryExchange, setGlossaryExchange] = useState<{
    lines: Array<{ speaker: CharacterId; stageDirection: string; text: string }>;
    index: number;
  } | null>(null);
  const [tvOpenedThisMonth, setTvOpenedThisMonth] = useState<boolean>(false);

  // Mom & Dad Smartphone Chat State
  const [parentTextSeenMonth, setParentTextSeenMonth] = useState<number>(0);
  const [parentReplySent, setParentReplySent] = useState<string | null>(null);
  const [muted, setMuted] = useState(() => soundEngine.isMuted());

  const table = useMemo(() => getExpertMacroTable(), []);
  const macro = table.months[Math.min(state.month - 1, table.months.length - 1)];
  const tvHeadline = useMemo(() => {
    const match = MONTH_SCRIPTS.find((m) => m.month === state.month);
    return match?.tvHeadline ?? macro.headline;
  }, [state.month, macro.headline]);

  const tutorialSteps = useMemo(() => getMonth1TutorialSteps(state, levers), [state, levers]);
  const isTutorialActive = state.month === 1 && state.runNumber === 1 && !tutorialDone;
  const activeTutStep = isTutorialActive ? tutorialSteps[tutorialStepIdx] : null;
  const activeSceneLines: TutorialChatLine[] | null = useMemo(() => {
    if (!activeTutStep?.lines) return null;
    if (activeTutStep.id === 'scene-b-rosa' && sceneBRosaFollowUp) {
      return [...activeTutStep.lines, ...sceneBRosaFollowUp];
    }
    return activeTutStep.lines;
  }, [activeTutStep, sceneBRosaFollowUp]);
  const activeSceneLine: TutorialChatLine | null =
    activeSceneLines && activeSceneLines.length > 0
      ? activeSceneLines[Math.min(tutLineIdx, activeSceneLines.length - 1)]
      : null;

  const forcedBeat = useMemo(() => getForcedBeatForMonth(state), [state]);
  const reactiveLines = useMemo(() => getReactiveDialogueForMonth(state), [state]);
  const parentText = useMemo(() => getQuarterlyParentText(state), [state]);
  const hasUnreadParentText = Boolean(parentText) && parentTextSeenMonth !== state.month;
  const lastReport = state.history[state.history.length - 1];

  // Determine active speaker & text for the giant frameless VN stage portrait + dialogue box
  const activeLine = reactiveLines[dialogueIdx % Math.max(1, reactiveLines.length)];
  const activeGlossaryLine = glossaryExchange
    ? glossaryExchange.lines[glossaryExchange.index]
    : null;

  const stageSpeaker: CharacterId = useMemo(() => {
    if (activeGlossaryLine) return activeGlossaryLine.speaker;
    if (activeSceneLine) return activeSceneLine.speaker;
    if (activeTutStep) {
      if (tutorialSecondaryShown && activeTutStep.secondaryLine) {
        return activeTutStep.secondaryLine.speaker;
      }
      return activeTutStep.speaker;
    }
    if (halePaidTip) return 'hale';
    if (!activeLine) return state.mayaStatus === 'working' ? 'maya' : 'sam';
    if (activeLine.speaker === 'lily') return 'sam';
    return activeLine.speaker;
  }, [
    activeGlossaryLine,
    activeSceneLine,
    activeTutStep,
    tutorialSecondaryShown,
    halePaidTip,
    activeLine,
    state.mayaStatus,
  ]);

  const displayedSpeakerName = useMemo(() => {
    if (activeGlossaryLine) {
      const meta = CHARACTER_META[activeGlossaryLine.speaker];
      return `${meta.name} · ${meta.role}`;
    }
    if (activeSceneLine) {
      if (activeSceneLine.speaker === 'rosa') return 'Rosa · Family Roaster';
      const meta = CHARACTER_META[activeSceneLine.speaker];
      return `${meta.name} · ${meta.role}`;
    }
    if (activeTutStep) {
      const sp =
        tutorialSecondaryShown && activeTutStep.secondaryLine
          ? activeTutStep.secondaryLine.speaker
          : activeTutStep.speaker;
      return `${CHARACTER_META[sp].name} · ${CHARACTER_META[sp].role}`;
    }
    if (halePaidTip) return 'Hale · Retired Econ Professor';
    if (activeLine?.speaker === 'lily') return 'Lily · Barista';
    const meta = CHARACTER_META[stageSpeaker];
    return `${meta.name} · ${meta.role}`;
  }, [
    activeGlossaryLine,
    activeSceneLine,
    activeTutStep,
    tutorialSecondaryShown,
    halePaidTip,
    activeLine,
    stageSpeaker,
  ]);

  const activeFullText = useMemo(() => {
    if (activeGlossaryLine) return activeGlossaryLine.text;
    if (activeSceneLine) return activeSceneLine.text;
    if (activeTutStep) {
      return tutorialSecondaryShown && activeTutStep.secondaryLine
        ? activeTutStep.secondaryLine.text
        : activeTutStep.text;
    }
    return halePaidTip ?? activeLine?.text ?? '';
  }, [activeGlossaryLine, activeSceneLine, activeTutStep, tutorialSecondaryShown, halePaidTip, activeLine]);

  const activeGuideTip = useMemo(() => {
    if (activeGlossaryLine || activeSceneLine || !activeTutStep) return null;
    return tutorialSecondaryShown && activeTutStep.secondaryLine
      ? activeTutStep.secondaryLine.guideTip
      : activeTutStep.guideTip ?? null;
  }, [activeGlossaryLine, activeSceneLine, activeTutStep, tutorialSecondaryShown]);

  // Reset typewriter whenever active text changes
  useEffect(() => {
    setTypedChars(0);
  }, [
    activeFullText,
    state.month,
    tutorialStepIdx,
    tutLineIdx,
    tutorialSecondaryShown,
    dialogueIdx,
    halePaidTip,
    glossaryExchange,
  ]);

  const isTyping = overlay === 'none' && typedChars < activeFullText.length;

  useEffect(() => {
    if (!isTyping) return;
    const timer = window.setTimeout(() => {
      const ch = activeFullText[typedChars];
      if (ch && /[a-zA-Z0-9]/.test(ch) && typedChars % 2 === 0) {
        soundEngine.playCharacterVoice(stageSpeaker);
      }
      setTypedChars((c) => Math.min(activeFullText.length, c + 1));
    }, 15);
    return () => window.clearTimeout(timer);
  }, [isTyping, typedChars, activeFullText, stageSpeaker]);

  // Dynamic BGM mood
  useEffect(() => {
    if (state.isGameOver) {
      soundEngine.setBgm('calm');
      return;
    }
    const tense =
      state.cash < 5_000 ||
      state.trust < 30 ||
      state.month === 6 ||
      state.month === 12 ||
      state.month === 21;
    soundEngine.setBgm(tense ? 'tense' : 'calm');
  }, [state.cash, state.trust, state.month, state.isGameOver]);

  const goToNextTutorialStep = () => {
    setTutorialSecondaryShown(false);
    setTutLineIdx(0);
    setSceneBRosaFollowUp(null);
    setSceneBRosaPitch('');
    setSceneAOrderSnapshot(null);
    if (tutorialStepIdx >= tutorialSteps.length - 1) {
      setTutorialDone(true);
    } else {
      setTutorialStepIdx((i) => i + 1);
    }
  };

  const handleCloseOverlay = () => {
    setOverlay('none');
    if (pendingTutAdvanceOnClose && activeTutStep?.target === pendingTutAdvanceOnClose) {
      setPendingTutAdvanceOnClose(null);
      // Scene A requires placing/confirming an order (any item > 0) before moving to Scene B
      if (activeTutStep.id === 'scene-a-pigeons') {
        const hasAnyOrder =
          levers.supplies.beans.orderQty > 0 ||
          levers.supplies.milk.orderQty > 0 ||
          levers.supplies.pastry.orderQty > 0;
        const changedFromSnap =
          !sceneAOrderSnapshot ||
          levers.supplies.beans.orderQty !== sceneAOrderSnapshot.beans ||
          levers.supplies.milk.orderQty !== sceneAOrderSnapshot.milk ||
          levers.supplies.pastry.orderQty !== sceneAOrderSnapshot.pastry;
        if (hasAnyOrder || changedFromSnap) {
          goToNextTutorialStep();
        }
        return;
      }
      // Scene C: peeking at the glowing wage panel returns cleanly to continue the scene
      if (activeTutStep.id === 'scene-c-raise') {
        return;
      }
      // Spec page 2: Player clicks TV -> modal opens. On close -> Hale delivers reaction line!
      if (activeTutStep.secondaryLine && !tutorialSecondaryShown) {
        setTutorialSecondaryShown(true);
        soundEngine.playCharacterVoice('hale');
      } else {
        goToNextTutorialStep();
      }
    }
  };

  const openSceneObject = (target: ActiveOverlay, tutKey?: string) => {
    if (target === 'tv') {
      soundEngine.playTvOn();
      setTvOpenedThisMonth(true);
    } else {
      soundEngine.playClick();
    }
    if (target === 'phone' && activeTutStep?.id === 'scene-a-pigeons') {
      setSceneAOrderSnapshot({
        beans: levers.supplies.beans.orderQty,
        milk: levers.supplies.milk.orderQty,
        pastry: levers.supplies.pastry.orderQty,
      });
    }
    if (target === 'parents') {
      setParentTextSeenMonth(state.month);
      setParentReplySent(null);
      soundEngine.playMessagePop();
    }
    setOverlay(target);
    if (activeTutStep && tutKey && activeTutStep.target === tutKey) {
      setPendingTutAdvanceOnClose(tutKey);
    }
  };

  const handleSceneBRosaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sceneBRosaPitch.trim() || sceneBRosaSending) return;
    setSceneBRosaSending(true);
    soundEngine.playClick();

    const prevDeal = state.negotiations.beans;
    const { result, nextDeal } = await negotiateWithSupplier(
      'beans',
      'family',
      sceneBRosaPitch.trim(),
      prevDeal.supplier === 'family'
        ? prevDeal
        : { supplier: 'family', discountPct: 0, attemptsThisMonth: 0, lockedOutThisMonth: false },
      { monthLabel: macro.dateLabel, orderQty: levers.supplies.beans.orderQty },
    );

    handleUpdateNegotiation('beans', nextDeal);
    setSceneBRosaSending(false);
    setSceneBRosaPitch('');

    const gotDiscount = result.discountAwardedPct > 0;
    if (gotDiscount) soundEngine.playCorrect();
    else soundEngine.playWrong();

    const followUps: TutorialChatLine[] = gotDiscount
      ? [
          {
            speaker: 'rosa',
            stageDirection: `smiling on the phone (-${(nextDeal.discountPct * 100).toFixed(1)}% applied)`,
            text: "Okay, okay, for family. Don't tell the others.",
          },
          {
            speaker: 'maya',
            text: "Look at you. Don't let it go to your head.",
          },
        ]
      : [
          {
            speaker: 'rosa',
            stageDirection: 'chuckling on the phone',
            text: "Ay, sweetheart, beans don't grow on promises.",
          },
          {
            speaker: 'maya',
            text: 'She says no to me too. Different angle next time.',
          },
        ];

    setSceneBRosaFollowUp(followUps);
    setTutLineIdx((activeTutStep?.lines?.length ?? 2));
  };

  const handleTutorialAction = () => {
    if (!activeTutStep) return;
    if (activeTutStep.target === 'tv' && !tutorialSecondaryShown) {
      openSceneObject('tv', 'tv');
      return;
    }
    if (activeTutStep.target === 'drawer') {
      openSceneObject('drawer', 'drawer');
      return;
    }
    if (activeTutStep.target === 'chalkboard') {
      openSceneObject('chalkboard', 'chalkboard');
      return;
    }
    if (activeTutStep.target === 'phone') {
      openSceneObject('phone', 'phone');
      return;
    }
    if (activeTutStep.target === 'ledger') {
      openSceneObject('ledger', 'ledger');
      return;
    }
    advanceTutorialStep();
  };

  const advanceTutorialStep = () => {
    soundEngine.playClick();
    if (!activeTutStep) return;

    // Multi-line conversation scenes (Scenes A, B, C, D)
    if (activeSceneLines && activeSceneLine) {
      // Scene A final line waits for player to open Supplier Phone & place an order (or Skip)
      if (activeSceneLine.requiresOrderAction) {
        openSceneObject('phone', 'phone');
        return;
      }
      // Scene B waits for player's free-text pitch to Rosa (unless follow-up already triggered)
      if (activeSceneLine.openRosaHaggleInput && !sceneBRosaFollowUp) {
        return;
      }
      if (tutLineIdx < activeSceneLines.length - 1) {
        setTutLineIdx((idx) => idx + 1);
      } else {
        goToNextTutorialStep();
      }
      return;
    }

    if (activeTutStep.secondaryLine && !tutorialSecondaryShown) {
      setTutorialSecondaryShown(true);
      soundEngine.playCharacterVoice('hale');
      return;
    }
    goToNextTutorialStep();
  };

  const handleUndoAll = () => {
    soundEngine.playClick();
    setLevers(buildDraftLeversFromState(state));
  };

  const handleOpenForMonth = () => {
    if (state.isGameOver) return;
    if (isTutorialActive) setTutorialDone(true);

    const next = simulateMonth(state, levers);
    const newestReport = next.history[next.history.length - 1];

    if (next.isGameOver) {
      soundEngine.playEnding(next.failReason === 'none');
    } else {
      soundEngine.playMonthStamp();
      if (newestReport && newestReport.netProfit >= 0) soundEngine.playCoinGain();
      else soundEngine.playCoinSpend();
      soundEngine.playCafeAmbience(
        newestReport?.staffQuitNames.length ? 'cup-clink' : 'espresso-brew',
      );
    }

    setState(next);
    setLevers(buildDraftLeversFromState(next));
    setDialogueIdx(0);
    setHalePaidTip(null);
    setGlossaryExchange(null);
    setTvOpenedThisMonth(false);
    setParentReplySent(null);
    if (!next.isGameOver) {
      setOverlay('report');
    }
  };

  const handleUpdateNegotiation = (category: SupplyCategory, nextDeal: NegotiationDeal) => {
    setState((prev) => ({
      ...prev,
      negotiations: {
        ...prev.negotiations,
        [category]: nextDeal,
      },
    }));
  };

  const handlePayHaleTip = () => {
    if (!state.haleVisiting) return;
    if (halePaidTip) {
      soundEngine.playClick();
      return;
    }
    if (state.cash < EXPERT_CONFIG.haleDeepTipCost) return;
    soundEngine.playCoinSpend();
    soundEngine.playCharacterVoice('hale');
    setState((prev) => ({
      ...prev,
      cash: Math.round((prev.cash - EXPERT_CONFIG.haleDeepTipCost) * 100) / 100,
    }));
    setHalePaidTip(getHalePaidDeepTip(state));
  };

  const handleRewindLoop = () => {
    const fresh = createInitialExpertState(state.runNumber + 1);
    setState(fresh);
    setLevers(buildDraftLeversFromState(fresh));
    setOverlay('none');
    setTutorialDone(true);
    setDialogueIdx(0);
    setHalePaidTip(null);
    setGlossaryExchange(null);
    setParentTextSeenMonth(0);
    setTvOpenedThisMonth(false);
  };

  if (state.isGameOver) {
    return (
      <ExpertEndingView
        state={state}
        onRewindLoop={handleRewindLoop}
        onExitToTitle={onExitToTitle}
      />
    );
  }

  const activeMenuCount = PRODUCT_ORDER.filter((id) => levers.products[id].active).length;
  const beansLbs = Math.round(getTotalBeansLbs(state));
  const milkGal = Math.round(state.milkGal);
  const hasPhoneOfferBadge = Boolean(
    forcedBeat?.hasCateringOffer || forcedBeat?.hasEquipmentLeaseOffer,
  );

  const handleStartTvGlossaryExchange = (termId: string) => {
    const term = GLOSSARY_TERMS[termId] ?? GLOSSARY_TERMS.arabica;
    setOverlay('none');
    setHalePaidTip(null);
    setGlossaryExchange({
      lines: state.haleVisiting
        ? [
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
          ]
        : [
            {
              speaker: 'boss',
              stageDirection: "glancing at Hale's empty stool, then reading the TV caption notes",
              text: term.bossQuestion,
            },
            {
              speaker: 'boss',
              stageDirection: 'reading the broadcast glossary · Free Definition',
              text: `${term.term}: ${term.haleDefinition}`,
            },
          ],
      index: 0,
    });
  };

  const handleAdvanceDialogueBox = () => {
    if (isTyping) {
      setTypedChars(activeFullText.length);
      return;
    }
    if (glossaryExchange) {
      soundEngine.playClick();
      if (glossaryExchange.index < glossaryExchange.lines.length - 1) {
        setGlossaryExchange({
          ...glossaryExchange,
          index: glossaryExchange.index + 1,
        });
      } else {
        setGlossaryExchange(null);
        // If TV was opened during Tutorial Step 2, advance cleanly once glossary Q&A finishes!
        if (pendingTutAdvanceOnClose === 'tv' && activeTutStep?.target === 'tv') {
          handleCloseOverlay();
        }
      }
      return;
    }
    if (activeTutStep) {
      advanceTutorialStep();
      return;
    }
    soundEngine.playClick();
    setHalePaidTip(null);
    setDialogueIdx((i) => (i + 1) % Math.max(1, reactiveLines.length));
  };
  const hasSvbBadge = Boolean(
    forcedBeat?.hasSvbAlert && state.deposits > EXPERT_CONFIG.svbInsuredDepositLimit,
  );

  const counterHighlight = (key: string) =>
    activeTutStep?.target === key
      ? 'border-[#F5C16C] ring-4 ring-[#F5C16C]/80 animate-pulse'
      : 'border-[#DFCBB1] hover:border-[#D46A28]';

  const trustBarColor =
    state.trust <= 25 ? 'bg-[#C44536]' : state.trust >= 70 ? 'bg-[#2F7D57]' : 'bg-[#E69F35]';

  return (
    <div className="flex h-[100dvh] w-screen flex-col overflow-hidden bg-[#F4E7D3] text-[#2B1B12] select-none">
      {/* SINGLE-ROW TOP HUD — Pixel-matched with Learner Mode TopHud */}
      <header className="compact-hud relative z-30 flex shrink-0 flex-nowrap items-center justify-between gap-1.5 sm:gap-2 border-b border-[#4A3222] bg-[#2B1B12] px-2.5 sm:px-4 py-1.5 sm:py-2 text-[#FFFBF5] shadow-md">
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
          <div className="flex items-center gap-1.5">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#D46A28] text-white shadow">
              <Coffee className="h-3.5 w-3.5" />
            </div>
            <div className="hidden lg:block">
              <p className="font-serif-cozy text-sm font-bold leading-none text-[#FFFBF5]">
                Rewinomics: Brew 2022
              </p>
              <p className="mt-0.5 text-[10px] font-medium text-[#D5BEA8]">
                Expert {state.runNumber > 1 ? `· Loop #${state.runNumber}` : ''}
              </p>
            </div>
          </div>

          <div className="shrink-0 rounded-lg border border-[#543B2B] bg-[#3B261B] px-2 sm:px-2.5 py-0.5 sm:py-1">
            <span className="font-mono-cozy text-[11px] sm:text-xs font-bold text-[#F5C16C]">
              M{state.month}/24
            </span>
            <span className="mx-1 text-[#8A6D5A]">·</span>
            <span className="text-[11px] sm:text-xs font-semibold text-[#F7ECE0]">
              {macro.dateLabel}
            </span>
          </div>
        </div>

        {/* Live Owner KPIs */}
        <div className="flex items-center gap-1.5 font-mono-cozy text-[11px] sm:text-xs">
          <span
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 font-extrabold ${
              state.cash < 5_000
                ? 'border-[#E89B92] bg-[#6B231A] text-[#FFD7D2]'
                : 'border-[#5BA87F]/50 bg-[#1B4230] text-[#C8F5DC]'
            }`}
          >
            <Wallet className="h-3.5 w-3.5" />${Math.round(state.cash).toLocaleString('en-US')}
          </span>

          <button
            type="button"
            onMouseEnter={() => soundEngine.playHover()}
            onClick={() => openSceneObject('phone', 'phone')}
            title={`Click to restock · On-hand: ${beansLbs} lb beans, ${milkGal} gal milk, ${state.pastryUnits} pastries | Queued order: +${levers.supplies.beans.orderQty} lb, +${levers.supplies.milk.orderQty} gal, +${levers.supplies.pastry.orderQty} pastries`}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-2 py-1 font-bold transition hover:border-[#F5C16C] ${
              beansLbs + levers.supplies.beans.orderQty < 100 ||
              milkGal + levers.supplies.milk.orderQty < 50 ||
              state.pastryUnits + levers.supplies.pastry.orderQty === 0
                ? 'border-[#E89B92] bg-[#6B231A] text-[#FFD7D2]'
                : 'border-white/15 bg-white/10 text-[#F5DFC2]'
            }`}
          >
            <span className="inline-flex items-center gap-0.5">
              <Coffee className="h-3 w-3 text-[#E6B87A]" />
              {beansLbs}lb
            </span>
            <span className="inline-flex items-center gap-0.5">
              <Milk className="h-3 w-3 text-[#9FD6DF]" />
              {milkGal}g
            </span>
            <span className="inline-flex items-center gap-0.5">
              <Croissant className="h-3 w-3 text-[#F5C16C]" />
              {state.pastryUnits + levers.supplies.pastry.orderQty}
            </span>
          </button>

          <span className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/10 px-2 py-1 font-bold">
            <Users className="h-3.5 w-3.5 text-[#8AD5AF]" />
            {state.staff.length}
          </span>

          <span className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/10 px-2 py-1 font-bold text-[#FBE5A2]">
            <Star className="h-3.5 w-3.5 fill-[#F5C16C] text-[#F5C16C]" />
            {state.rating.toFixed(1)}
          </span>

          <span
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 font-bold ${
              state.trust < 30
                ? 'border-[#E89B92] bg-[#6B231A] text-[#FFD7D2]'
                : 'border-white/15 bg-white/10 text-[#F5DFC2]'
            }`}
          >
            <Heart className="h-3.5 w-3.5 text-[#E88D82]" />
            {state.trust}
          </span>
        </div>

        {/* Utility Buttons */}
        <div className="flex items-center gap-1.5">
          {lastReport && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setOverlay('report');
              }}
              className="hidden sm:inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/15 bg-white/10 px-2 py-1 text-[11px] font-bold text-[#F5DFC2] hover:bg-white/20"
            >
              <BookOpen className="h-3.5 w-3.5 text-[#F5C16C]" />
              <span>Report</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setOverlay('tutorial-help');
            }}
            className="cursor-pointer rounded-lg border border-white/15 bg-white/10 p-1.5 text-[#F5C16C] hover:bg-white/20"
            title="Reopen Maya's Interactive Guide (?)"
            aria-label="Help guide"
          >
            <HelpCircle className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setMuted(soundEngine.toggleMute())}
            className="cursor-pointer rounded-lg border border-white/15 bg-white/10 p-1.5 text-[#F5DFC2] hover:bg-white/20"
            aria-label="Toggle Mute"
          >
            {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onExitToTitle();
            }}
            className="cursor-pointer rounded-lg border border-white/15 bg-white/10 p-1.5 text-[#F5DFC2] hover:bg-white/20"
            title="Back to Title Screen"
            aria-label="Home"
          >
            <Home className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      {/* RICH COZY CAFÉ STAGE — IDENTICAL BACKGROUND TO LEARNER MODE! */}
      <main className="relative flex min-h-0 flex-1 flex-col justify-end overflow-hidden px-3 pb-3 sm:px-5 sm:pb-4">
        <CafeSceneBackground
          menuPrices={{
            latte: levers.products.latte.price,
            drip: levers.products.drip.price,
            muffin: levers.products.muffin.price,
          }}
          tvHeadline={tvHeadline}
          tvUnread={!tvOpenedThisMonth}
          onOpenTv={() => openSceneObject('tv', 'tv')}
          onOpenChalkboard={() => openSceneObject('chalkboard', 'chalkboard')}
          activeMenuCount={activeMenuCount}
          highlightTv={activeTutStep?.target === 'tv' && !tutorialSecondaryShown}
          highlightChalkboard={activeTutStep?.target === 'chalkboard'}
        />

        {/* Subtle Stool Status Badges on Left Side (Shows Empty Stools when Hale/Jake Leave!) */}
        <div className="pointer-events-none absolute top-[150px] left-4 sm:left-6 z-10 hidden md:flex flex-col gap-1.5">
          <div
            className={`inline-flex items-center gap-2 rounded-xl border px-2.5 py-1 text-[11px] font-bold shadow-sm backdrop-blur-xs ${
              state.haleVisiting
                ? 'border-[#DFCBB1] bg-[#FFFBF5]/90 text-[#3A2416]'
                : 'border-[#C44536]/50 bg-[#FCE8E6]/95 text-[#8E2A1E]'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${state.haleVisiting ? 'bg-[#2F7D57]' : 'bg-[#C44536]'}`}
            />
            <span>{state.haleVisiting ? 'Hale at Stool #1' : 'Hale’s Stool Empty'}</span>
          </div>

          <div
            className={`inline-flex items-center gap-2 rounded-xl border px-2.5 py-1 text-[11px] font-bold shadow-sm backdrop-blur-xs ${
              state.jakeVisiting
                ? 'border-[#DFCBB1] bg-[#FFFBF5]/90 text-[#3A2416]'
                : 'border-[#C44536]/50 bg-[#FCE8E6]/95 text-[#8E2A1E]'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${state.jakeVisiting ? 'bg-[#D46A28]' : 'bg-[#C44536]'}`}
            />
            <span>{state.jakeVisiting ? 'Jake at Stool #2' : 'Jake Went to Chain'}</span>
          </div>

          {state.mayaStatus === 'quit' && (
            <div className="rounded-xl border border-[#C44536]/50 bg-[#FFF8EE]/95 px-2.5 py-1 font-hand-cozy text-xs font-bold text-[#8E2A1E] shadow-sm">
              “Water the plant. — M”
            </div>
          )}
        </div>

        {/* BIG FRAMELESS CHARACTER STAGE PORTRAIT (Same size & life as Learner Mode!) */}
        <div className="pointer-events-none relative z-10 flex min-h-0 flex-1 items-end justify-center overflow-visible">
          <CharacterStagePortrait character={stageSpeaker} isTalking={isTyping} />
        </div>

        {/* BOTTOM VISUAL NOVEL DIALOGUE BOX + DIEGETIC COUNTER ACTION DOCK */}
        <div className="relative z-20 mx-auto w-full max-w-4xl space-y-2">
          {/* Full-Sized Visual Novel Dialogue Box (Comfortable font size + Floating Nameplate!) */}
          <div
            role="button"
            tabIndex={0}
            onClick={handleAdvanceDialogueBox}
            onKeyDown={(e) => {
              if (e.target !== e.currentTarget) return;
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleAdvanceDialogueBox();
              }
            }}
            className={`compact-dialogue-box relative cursor-pointer rounded-3xl border-2 px-5 pt-5 pb-3.5 shadow-[0_18px_40px_rgba(43,27,18,0.22)] backdrop-blur-sm transition focus:outline-none ${
              glossaryExchange
                ? 'border-[#2C7A8C] bg-[#F5FBFD]/98 hover:border-[#1E5D6B]'
                : 'border-[#DFCBB1] bg-[#FFFBF5]/97 hover:border-[#C7A078]'
            }`}
          >
            {/* Floating Speaker Nameplate perched on top-left border */}
            <div className="absolute -top-3.5 left-5 flex items-center gap-2">
              <span
                style={{ backgroundColor: CHARACTER_META[stageSpeaker].border }}
                className="rounded-full px-3.5 py-1 text-xs font-extrabold tracking-wide text-white shadow-md"
              >
                {displayedSpeakerName}
              </span>
              {activeGlossaryLine ? (
                <span className="hidden sm:inline-block rounded-full border border-[#A9D6DF] bg-[#F5FBFD] px-2.5 py-0.5 text-[11px] font-medium italic text-[#1E5D6B] shadow-sm">
                  ({activeGlossaryLine.stageDirection})
                </span>
              ) : activeSceneLine?.stageDirection ? (
                <span className="hidden sm:inline-block rounded-full border border-[#E2D0B8] bg-[#FFFBF5] px-2.5 py-0.5 text-[11px] font-medium italic text-[#6B5140] shadow-sm">
                  ({activeSceneLine.stageDirection})
                </span>
              ) : (
                activeTutStep && (
                  <span className="rounded-full border border-[#F5C16C] bg-[#FFF8E6] px-2.5 py-0.5 text-[11px] font-extrabold text-[#8C5427] shadow-sm">
                    Guide {tutorialStepIdx + 1}/{tutorialSteps.length} · {activeTutStep.title}
                  </span>
                )
              )}
            </div>

            {/* Right Header Tag */}
            <div className="flex items-center justify-end gap-2">
              {glossaryExchange ? (
                <span className="font-mono-cozy text-[11px] font-extrabold text-[#2C7A8C]">
                  CAFÉ TV GLOSSARY · FREE Q&amp;A · {glossaryExchange.index + 1}/
                  {glossaryExchange.lines.length}
                </span>
              ) : activeTutStep ? (
                <div className="flex items-center gap-2">
                  {activeSceneLines && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        soundEngine.playClick();
                        goToNextTutorialStep();
                      }}
                      className="cursor-pointer rounded-lg border border-[#DFCBB1] bg-[#FAF4EB] px-2 py-0.5 text-[11px] font-bold text-[#634A3A] hover:border-[#D46A28] hover:text-[#2B1B12]"
                    >
                      Skip
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      soundEngine.playClick();
                      setTutorialDone(true);
                    }}
                    className="cursor-pointer rounded-lg px-2 py-0.5 text-[11px] font-bold text-[#8A6D5A] underline hover:text-[#2B1B12]"
                  >
                    Skip tour
                  </button>
                </div>
              ) : (
                <span className="font-mono-cozy text-[11px] font-bold text-[#8A6D5A]">
                  {halePaidTip
                    ? 'Paid Deep Tip ($50) · Click to return'
                    : `Floor Chatter ${(dialogueIdx % Math.max(1, reactiveLines.length)) + 1}/${reactiveLines.length} · Click for next`}
                </span>
              )}
            </div>

            {/* Big Readable Typewriter Quote */}
            <p className="compact-dialogue-text mt-1.5 min-h-[2.75rem] text-base sm:text-lg leading-relaxed font-semibold text-[#2B1B12]">
              “{activeFullText.slice(0, typedChars)}”
              {isTyping && (
                <span className="ml-0.5 inline-block h-4 w-1.5 animate-pulse rounded-sm bg-[#D46A28] align-middle" />
              )}
            </p>

            {/* Crystal-Clear Interactive Tutorial Guide Bar (Only During M1 Tour) */}
            {activeGuideTip && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="mt-2.5 flex flex-col gap-2 rounded-2xl border border-[#E6B87A] bg-[#FFF7E8] px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-2 text-xs font-semibold leading-snug text-[#4A3222]">
                  <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[#D46A28]" />
                  <span>{activeGuideTip}</span>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  {activeTutStep?.actionLabel && !tutorialSecondaryShown && (
                    <button
                      type="button"
                      onMouseEnter={() => soundEngine.playHover()}
                      onClick={handleTutorialAction}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#D46A28] px-3.5 py-1.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#B8571C]"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-[#FBE5A2]" />
                      <span>{activeTutStep.actionLabel}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={advanceTutorialStep}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#2B1B12] px-3 py-1.5 text-xs font-extrabold text-white hover:bg-[#3A2416]"
                  >
                    <span>
                      {tutorialStepIdx === tutorialSteps.length - 1 ? 'Start Playing' : 'Next'}
                    </span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* Natural Multi-Line Conversation Controls (Scenes A, B, C, D) */}
            {activeSceneLine && !glossaryExchange && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="mt-2.5 border-t border-[#EFE3D3] pt-2.5"
              >
                {activeSceneLine.openRosaHaggleInput && !sceneBRosaFollowUp ? (
                  <form
                    onSubmit={handleSceneBRosaSubmit}
                    onKeyDown={(e) => e.stopPropagation()}
                    className="flex flex-col gap-2 sm:flex-row sm:items-center"
                  >
                    <input
                      type="text"
                      value={sceneBRosaPitch}
                      onChange={(e) => setSceneBRosaPitch(e.target.value)}
                      onKeyDown={(e) => e.stopPropagation()}
                      placeholder="Write your free-text pitch to Rosa (she likes warmth & loyalty, hates cheapskates)..."
                      maxLength={220}
                      className="min-w-0 flex-1 select-text rounded-xl border-2 border-[#DFCBB1] bg-white px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#2B1B12] focus:border-[#D46A28] focus:outline-none"
                    />
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="submit"
                        disabled={sceneBRosaSending || !sceneBRosaPitch.trim()}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#D46A28] px-4 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-[#B8571C] disabled:opacity-45"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>{sceneBRosaSending ? 'Calling...' : 'Pitch to Rosa'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          goToNextTutorialStep();
                        }}
                        className="cursor-pointer rounded-xl border border-[#DFCBB1] bg-[#FAF4EB] px-3 py-2 text-xs font-bold text-[#634A3A] hover:border-[#8C5427]"
                      >
                        Skip
                      </button>
                    </div>
                  </form>
                ) : activeSceneLine.requiresOrderAction ? (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#6B5140]">
                      Place any order in the Supplier Phone to continue (or Skip).
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onMouseEnter={() => soundEngine.playHover()}
                        onClick={() => openSceneObject('phone', 'phone')}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#D46A28] px-4 py-1.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#B8571C]"
                      >
                        <Phone className="h-3.5 w-3.5" />
                        <span>Open Supplier Phone</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          goToNextTutorialStep();
                        }}
                        className="cursor-pointer rounded-xl border border-[#DFCBB1] bg-[#FAF4EB] px-3 py-1.5 text-xs font-bold text-[#634A3A]"
                      >
                        Skip
                      </button>
                    </div>
                  </div>
                ) : !isTyping && activeSceneLine.playerReplyLabel ? (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onMouseEnter={() => soundEngine.playHover()}
                      onClick={advanceTutorialStep}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-xl border-2 border-[#2F7D57]/60 bg-[#F2FAF5] px-4 py-2 text-xs sm:text-sm font-extrabold text-[#1F5C3F] shadow-xs transition hover:-translate-y-0.5 hover:border-[#2F7D57] hover:bg-[#E6F4EC]"
                    >
                      <span>“{activeSceneLine.playerReplyLabel}”</span>
                      <ChevronRight className="h-4 w-4" />
                    </button>

                    {activeTutStep?.highlightWageField && (
                      <button
                        type="button"
                        onClick={() => openSceneObject('ledger', 'ledger')}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#D46A28]/50 bg-[#FFF5EA] px-3 py-1.5 text-xs font-extrabold text-[#9A4215] hover:bg-[#FCE8D4]"
                      >
                        <Landmark className="h-3.5 w-3.5" />
                        <span>Inspect Wage Panel</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {activeTutStep?.highlightWageField && (
                        <button
                          type="button"
                          onClick={() => openSceneObject('ledger', 'ledger')}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#D46A28]/50 bg-[#FFF5EA] px-3 py-1 text-xs font-extrabold text-[#9A4215] hover:bg-[#FCE8D4]"
                        >
                          <Landmark className="h-3.5 w-3.5" />
                          <span>Inspect Wage Panel</span>
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={handleAdvanceDialogueBox}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#2B1B12] px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-[#3A2416]"
                    >
                      <span>{isTyping ? 'Skip text' : 'Next'}</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Non-Tutorial Quick Footer (Glossary Q&A Controls OR Ask Hale $50 + Next Quote) */}
            {!activeGuideTip && !activeSceneLine && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="mt-2 flex items-center justify-between gap-2 border-t border-[#EFE3D3] pt-2"
              >
                {glossaryExchange ? (
                  <>
                    <span className="text-[11px] font-medium text-[#2C7A8C]">
                      {glossaryExchange.index === 0
                        ? state.haleVisiting
                          ? 'Click for Hale’s explanation'
                          : 'Click to read the TV definition'
                        : 'Click to return to the shop'}
                    </span>
                    <button
                      type="button"
                      onClick={handleAdvanceDialogueBox}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#1E5D6B] px-3.5 py-1 text-xs font-extrabold text-white hover:bg-[#154550]"
                    >
                      <span>
                        {isTyping
                          ? 'Skip'
                          : glossaryExchange.index === 0
                            ? state.haleVisiting
                              ? 'Hear Hale ▸'
                              : 'Read Note ▸'
                            : 'Got it ✓'}
                      </span>
                    </button>
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-2">
                      {state.haleVisiting && (
                        <button
                          type="button"
                          disabled={!halePaidTip && state.cash < EXPERT_CONFIG.haleDeepTipCost}
                          onMouseEnter={() => soundEngine.playHover()}
                          onClick={handlePayHaleTip}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#6B442A]/50 bg-[#FAF2E6] px-3 py-1 text-xs font-extrabold text-[#4A2E1B] transition hover:bg-[#EFE0C9] disabled:opacity-40"
                        >
                          <Coins className="h-3.5 w-3.5 text-[#D46A28]" />
                          <span>
                            {halePaidTip ? 'Showing Hale’s Tip' : 'Ask Hale Deep Tip ($50)'}
                          </span>
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setHalePaidTip(null);
                        setDialogueIdx((i) => (i + 1) % Math.max(1, reactiveLines.length));
                      }}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#2B1B12] px-3 py-1 text-xs font-bold text-white hover:bg-[#3A2416]"
                    >
                      <span>Next Quote</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          {/* CLEAN COUNTER ACTION BAR: 3 Desk Tools + Parent Phone + Undo All + Open for Month */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Desk Objects */}
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onMouseEnter={() => soundEngine.playHover()}
                onClick={() => openSceneObject('drawer', 'drawer')}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-2xl border-2 bg-[#FFFBF5] px-3 py-2 text-xs font-extrabold text-[#2B1B12] shadow-md transition hover:-translate-y-0.5 ${counterHighlight('drawer')}`}
              >
                <Receipt className="h-4 w-4 text-[#8C5427]" />
                <span>Cash Drawer</span>
              </button>

              <button
                type="button"
                onMouseEnter={() => soundEngine.playHover()}
                onClick={() => openSceneObject('phone', 'phone')}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-2xl border-2 bg-[#FFFBF5] px-3 py-2 text-xs font-extrabold text-[#2B1B12] shadow-md transition hover:-translate-y-0.5 ${counterHighlight('phone')}`}
              >
                <Phone className="h-4 w-4 text-[#D46A28]" />
                <span>Supplier Phone</span>
                {hasPhoneOfferBadge && (
                  <span className="rounded-full bg-[#C44536] px-1.5 py-0.5 text-[9px] font-extrabold text-white">
                    OFFER
                  </span>
                )}
              </button>

              <button
                type="button"
                onMouseEnter={() => soundEngine.playHover()}
                onClick={() => openSceneObject('ledger', 'ledger')}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-2xl border-2 bg-[#FFFBF5] px-3 py-2 text-xs font-extrabold text-[#2B1B12] shadow-md transition hover:-translate-y-0.5 ${counterHighlight('ledger')}`}
              >
                <Landmark className="h-4 w-4 text-[#2F7D57]" />
                <span>Management Ledger</span>
                {hasSvbBadge && (
                  <span className="rounded-full bg-[#C44536] px-1.5 py-0.5 text-[9px] font-extrabold text-white">
                    SVB!
                  </span>
                )}
              </button>

              {parentText && (
                <button
                  type="button"
                  onMouseEnter={() => soundEngine.playHover()}
                  onClick={() => openSceneObject('parents')}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-2xl border-2 px-3 py-2 text-xs font-extrabold shadow-md transition hover:-translate-y-0.5 ${
                    hasUnreadParentText
                      ? 'animate-call-glow border-[#8AD5AF] bg-[#2F7D57] text-white'
                      : 'border-[#2F7D57]/40 bg-[#E6F4EC] text-[#1F5C3F]'
                  }`}
                >
                  <Smartphone className="h-4 w-4" />
                  <span>Mom &amp; Dad</span>
                </button>
              )}
            </div>

            {/* Undo All + Flip Sign Open Button */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onMouseEnter={() => soundEngine.playHover()}
                onClick={handleUndoAll}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-2xl border-2 border-[#DFCBB1] bg-[#FFFBF5] px-3 py-2 text-xs font-extrabold text-[#634A3A] shadow transition hover:border-[#8C5427]"
                title="Reset all draft changes for this month"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Undo All</span>
              </button>

              <button
                type="button"
                onMouseEnter={() => soundEngine.playHover()}
                onClick={handleOpenForMonth}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-2xl border-2 border-[#F5C16C] bg-gradient-to-b from-[#DF7631] to-[#C2591A] px-5 py-2 text-xs sm:text-sm font-extrabold text-white shadow-xl transition hover:-translate-y-0.5 hover:brightness-105 active:scale-[0.98] ${
                  activeTutStep?.target === 'open'
                    ? 'ring-4 ring-[#F5C16C] animate-pulse'
                    : ''
                }`}
              >
                <Store className="h-4 w-4" />
                <span>Open for {macro.dateLabel}</span>
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* MODALS & OVERLAYS */}
      {overlay === 'report' && lastReport && (
        <MonthlyReportModal
          report={lastReport}
          nextMonthLabel={macro.dateLabel}
          onContinue={() => setOverlay('none')}
        />
      )}

      {overlay === 'tv' && (
        <CafeTvModal
          macro={macro}
          tvHeadline={tvHeadline}
          onAskTerm={handleStartTvGlossaryExchange}
          onClose={handleCloseOverlay}
        />
      )}

      {overlay === 'chalkboard' && (
        <ChalkboardModal
          products={levers.products}
          onChange={(nextProducts) => setLevers((prev) => ({ ...prev, products: nextProducts }))}
          onClose={handleCloseOverlay}
        />
      )}

      {overlay === 'drawer' && (
        <CashDrawerModal state={state} levers={levers} onClose={handleCloseOverlay} />
      )}

      {overlay === 'phone' && (
        <SupplierPhoneModal
          state={state}
          levers={levers}
          monthLabel={macro.dateLabel}
          hasCateringOffer={Boolean(forcedBeat?.hasCateringOffer)}
          hasEquipmentLeaseOffer={Boolean(forcedBeat?.hasEquipmentLeaseOffer)}
          onChangeLevers={setLevers}
          onUpdateNegotiation={handleUpdateNegotiation}
          onClose={handleCloseOverlay}
        />
      )}

      {overlay === 'ledger' && (
        <ManagementLedgerModal
          state={state}
          levers={levers}
          hasSvbAlert={Boolean(forcedBeat?.hasSvbAlert)}
          highlightWage={Boolean(activeTutStep?.highlightWageField)}
          onChangeLevers={setLevers}
          onClose={handleCloseOverlay}
        />
      )}

      {/* REALISTIC SMARTPHONE CHAT FOR QUARTERLY MOM & DAD TEXTS (Matches Learner Mode!) */}
      {overlay === 'parents' && parentText && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C120C]/80 p-2 sm:p-4 backdrop-blur-sm">
          <AutoFitBox padding={10}>
            <div className="animate-modal-pop flex w-[min(94vw,400px)] flex-col items-center gap-2.5">
              {/* Sleek Non-Overlapping Trust Bar Above Phone Bezel */}
              <div className="flex w-full items-center gap-3 rounded-2xl border-2 border-[#DFCBB1] bg-[#FFFBF5] px-4 py-2 shadow-lg">
                <Heart className="h-4 w-4 shrink-0 text-[#C44536]" />
                <div className="flex-1">
                  <div className="flex items-center justify-between text-[11px] font-extrabold text-[#2B1B12]">
                    <span>Parents’ Trust (0 = Parents Take Over)</span>
                    <span className="font-mono-cozy">{state.trust} / 100</span>
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[#E6D5BE]">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${trustBarColor}`}
                      style={{ width: `${state.trust}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Smartphone Bezel */}
              <div className="flex w-full flex-col overflow-hidden rounded-[34px] border-[7px] border-[#1F1A18] bg-[#EFEAE2] shadow-[0_24px_60px_rgba(0,0,0,0.45)]">
                {/* Status Bar + Dynamic Island */}
                <div className="flex shrink-0 items-center justify-between bg-[#1F1A18] px-5 pt-2 pb-1.5 text-[10px] font-bold text-white">
                  <span>9:41</span>
                  <div className="h-3.5 w-20 rounded-full bg-black" />
                  <div className="flex items-center gap-1">
                    <Wifi className="h-3 w-3" />
                    <span>5G</span>
                  </div>
                </div>

                {/* Chat Header with Mom & Dad Avatars */}
                <div className="flex shrink-0 items-center justify-between border-b border-[#DCD2C4] bg-[#F7F3EC] px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <div className="flex -space-x-2">
                      <CharacterAvatar character="mom" size={32} className="rounded-full border-2" />
                      <CharacterAvatar character="dad" size={32} className="rounded-full border-2" />
                    </div>
                    <div>
                      <p className="text-xs font-extrabold text-[#2B1B12]">
                        Mom &amp; Dad · Family Chat
                      </p>
                      <p className="text-[10px] font-semibold text-[#2F7D57]">
                        {macro.dateLabel} Quarterly Check-in
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOverlay('none')}
                    className="cursor-pointer rounded-full bg-[#E6DCD0] p-1 text-[#4A3222] hover:bg-[#D8CBB8]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Chat Message Bubbles */}
                <div className="space-y-2.5 px-3.5 py-3.5">
                  <div className="flex flex-col items-start">
                    <span className="mb-0.5 ml-1 text-[9px] font-bold text-[#7A614F]">Mom</span>
                    <div className="max-w-[90%] rounded-2xl rounded-tl-sm bg-white px-3.5 py-2 text-[13px] leading-snug font-medium text-[#2B1B12] shadow-sm">
                      {parentText}
                    </div>
                  </div>

                  {parentReplySent && (
                    <div className="animate-modal-pop flex flex-col items-end">
                      <div className="max-w-[88%] rounded-2xl rounded-tr-sm bg-[#2F7D57] px-3.5 py-2 text-[13px] leading-snug font-medium text-white shadow-sm">
                        {parentReplySent}
                      </div>
                      <span className="mt-0.5 mr-1 text-[9px] font-bold text-[#7A614F]">
                        Read ✓✓
                      </span>
                    </div>
                  )}
                </div>

                {/* Quick Flavor Replies / Close */}
                <div className="border-t border-[#DCD2C4] bg-[#F7F3EC] p-3">
                  {!parentReplySent ? (
                    <div className="space-y-1.5">
                      <p className="text-[10px] font-extrabold tracking-wider text-[#7A614F] uppercase">
                        Quick Reply (Flavor)
                      </p>
                      {FLAVOR_PARENT_REPLIES.map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => {
                            soundEngine.playMessagePop();
                            setParentReplySent(r);
                          }}
                          className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-[#DFCBB1] bg-white px-3 py-2 text-left text-xs font-bold text-[#2B1B12] transition hover:border-[#2F7D57] hover:bg-[#F2FAF5]"
                        >
                          <span>{r}</span>
                          <Send className="h-3.5 w-3.5 shrink-0 text-[#2F7D57]" />
                        </button>
                      ))}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setOverlay('none');
                      }}
                      className="w-full cursor-pointer rounded-xl bg-[#2B1B12] py-2 text-xs font-extrabold text-white transition hover:bg-[#3A2416]"
                    >
                      Put Phone Away ✓
                    </button>
                  )}
                </div>
              </div>
            </div>
          </AutoFitBox>
        </div>
      )}

      {/* "?" Reopenable Quick Guide + Replay Full Tour Modal */}
      {overlay === 'tutorial-help' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C120C]/70 p-4 backdrop-blur-xs">
          <AutoFitBox padding={10} className="w-[min(94vw,640px)]">
            <div className="animate-modal-pop rounded-3xl border-2 border-[#5C3A21] bg-[#FFFBF5] p-5 shadow-2xl">
              <div className="flex items-center justify-between border-b border-[#EFE3D3] pb-2.5">
                <h3 className="font-serif-cozy text-lg font-bold">
                  Maya’s Counter Guide — How Expert Mode Works
                </h3>
                <button
                  type="button"
                  onClick={() => setOverlay('none')}
                  className="cursor-pointer rounded-xl bg-[#FAF2E6] p-1.5"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ul className="mt-3 space-y-1.5 text-xs font-semibold text-[#3D271B]">
                <li>
                  • <strong>Café TV (Top-Left Wall):</strong> Leading signals! Arabica hits bean
                  invoices 2 months later; Dairy, CPI, Sentiment &amp; Unemp lag 1 month. Click any
                  term for a FREE Hale definition.
                </li>
                <li>
                  • <strong>Chalkboard Menu (Top-Right Wall):</strong> Toggle any of 8 items ON/OFF
                  and set prices freely (turning off all food cuts drink demand -8%).
                </li>
                <li>
                  • <strong>Cash Drawer:</strong> Raw supplier invoices, rent, utilities, and
                  recipes—check your own cup margins!
                </li>
                <li>
                  • <strong>Supplier Phone:</strong> Choose Family (+0.2★), Wholesaler (cheapest,
                  12% late), or Importer, order stock (50% milk &amp; 100% pastry leftovers spoil!),
                  and haggle in your own words (up to -15%).
                </li>
                <li>
                  • <strong>Management Ledger:</strong> Set wages, hire/lay off baristas, opening
                  hours, overtime, marketing, variable loans (Prime + 2.75%), and CD deposits.
                </li>
                <li>
                  • <strong>Fail Rules:</strong> Cash below $0 at month end = Bankrupt. Parents
                  Trust reaching 0 = Parents take over.
                </li>
              </ul>
              <div className="mt-4 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setOverlay('none');
                    setTutorialDone(false);
                    setTutorialStepIdx(0);
                    setTutLineIdx(0);
                    setTutorialSecondaryShown(false);
                    setSceneBRosaFollowUp(null);
                    setSceneBRosaPitch('');
                  }}
                  className="cursor-pointer rounded-xl border border-[#DFCBB1] bg-[#FAF4EB] px-3.5 py-1.5 text-xs font-extrabold text-[#4A3222] hover:border-[#D46A28]"
                >
                  Replay Interactive Tour
                </button>
                <button
                  type="button"
                  onClick={() => setOverlay('none')}
                  className="cursor-pointer rounded-xl bg-[#D46A28] px-4 py-1.5 text-xs font-extrabold text-white"
                >
                  Back to Shop ✓
                </button>
              </div>
            </div>
          </AutoFitBox>
        </div>
      )}
    </div>
  );
};
