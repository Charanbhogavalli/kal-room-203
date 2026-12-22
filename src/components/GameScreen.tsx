import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  DayDecisionRecord,
  DayRecord,
  DaySummaryData,
  DifficultyMode,
  FailureEvidence,
  PhoneStatus,
  PlacedTask,
  StoryChoice,
  TaskPiece,
  TaskRotation,
  WeekSaveState,
} from '../types/game';
import {
  GRID_SIZE,
  TOTAL_DAYS,
  TOTAL_ENERGY,
  buildIncomingTasksForDay,
  getExtraBlockedCellsForDay,
  getFixedBlockForDay,
  inferTaskCategory,
} from '../data/prototypeData';
import { getDifficultyConfig, isDayRainy, rotateShape } from '../data/difficultyData';
import {
  DAY_TEASERS,
  InterruptionChoice,
  InterruptionEvent,
  getCharacterReaction,
  getInterruptionForDay,
  getStoryEventForDay,
} from '../data/storyData';
import {
  buildDayRecord,
  clampReadiness,
  clampTrust,
  computeDailyEffects,
} from '../utils/endingEvaluator';
import { evaluateEarlyFailure } from '../utils/survivalEngine';
import { GameHUD } from './GameHUD';
import { Notebook } from './Notebook';
import { TaskTray } from './TaskTray';
import { TomorrowPanel } from './TomorrowPanel';
import { GameActions } from './GameActions';
import { EndOfDayModal } from './EndOfDayModal';
import { StoryEventModal } from './StoryEventModal';
import { CashCounterModal } from './CashCounterModal';
import { PhoneRepairModal } from './PhoneRepairModal';
import { InterruptionModal } from './InterruptionModal';
import { BorrowModal } from './BorrowModal';
import { WoodenPencilProp } from './DeskProps';
import {
  playBreakerClick,
  playClockTick,
  playDoorKnock,
  playLampClick,
  playNoteSnap,
  playPaperRustle,
  playRainBurst,
  playSoftChime,
  playStampThunk,
  playThreadTwang,
  playWoodTap,
} from '../utils/sound';

export interface RoomTelemetrySnapshot {
  day: number;
  money: number;
  energy: number;
  energyMax: number;
  readiness: number;
  raviTrust: number;
  meeraTrust: number;
  phoneStatus: PhoneStatus;
  deferredCount: number;
  placedCellsCount: number;
  examFeePaid: boolean;
  examFeeAmount: number;
  hasRaviDoorPacket: boolean;
  hungry: boolean;
  isRaining: boolean;
  powerCut: boolean;
  debt: number;
  urgencyLevel: number;
  hasDoorNote: boolean;
}

interface GameScreenProps {
  soundEnabled: boolean;
  difficulty?: DifficultyMode;
  weekSave: WeekSaveState;
  view3dEnabled?: boolean;
  roomInspectMode?: boolean;
  onToggleRoomView?: () => void;
  onRoomTelemetry?: (snapshot: RoomTelemetrySnapshot) => void;
  onThreadPulse?: () => void;
  onStampPulse?: () => void;
  onUpdateSave: (next: WeekSaveState) => void;
  onFinishWeek: (completedRecords: DayRecord[], finalMeta: {
    finalBudget: number;
    finalReadiness: number;
    finalRaviTrust: number;
    finalMeeraTrust: number;
    debtRemaining: number;
    debtSource: WeekSaveState['debtSource'];
    earlyFailure?: FailureEvidence;
    phoneStatus?: PhoneStatus;
  }) => void;
  onReturnTitle: () => void;
  onOpenSettings: () => void;
}

export const GameScreen: React.FC<GameScreenProps> = ({
  soundEnabled,
  difficulty: difficultyProp,
  weekSave,
  view3dEnabled = false,
  roomInspectMode = false,
  onToggleRoomView,
  onRoomTelemetry,
  onThreadPulse,
  onStampPulse,
  onUpdateSave,
  onFinishWeek,
  onReturnTitle,
  onOpenSettings,
}) => {
  const {
    day,
    carryBudget,
    examReadiness,
    raviTrust,
    meeraTrust,
    phoneStatus,
    energyCap,
    storyFlags,
    dayChoices,
    activeDayChoiceDone,
    dayTasks,
    placedTasks,
    deferredIds,
    refusedIds,
    dayRecords,
  } = weekSave;

  const difficulty: DifficultyMode = difficultyProp ?? weekSave.difficulty ?? 'hard';
  const cfg = useMemo(() => getDifficultyConfig(difficulty), [difficulty]);
  const debt = weekSave.debt ?? 0;
  const debtSource = weekSave.debtSource ?? 'none';
  const hungry = Boolean(weekSave.hungry);
  const printed = Boolean(weekSave.printed);
  const hasPowerCut = Boolean(weekSave.hasPowerCut);
  const interruptionEventsSeen = weekSave.interruptionEventsSeen ?? [];
  const energyDebtStreak = weekSave.energyDebtStreak ?? 0;
  const studyPostponeCount = weekSave.studyPostponeCount ?? 0;
  const dayIsRainy = isDayRainy(day) || Boolean(weekSave.isRaining);

  const fixedBlock = useMemo(() => getFixedBlockForDay(day), [day]);
  const extraBlockedCells = useMemo(
    () =>
      getExtraBlockedCellsForDay(day, difficulty, {
        hasDebtShop: debt > 0 && debtSource === 'shop',
        hasPowerCut,
        phoneBroken: phoneStatus === 'broken',
      }),
    [day, difficulty, debt, debtSource, hasPowerCut, phoneStatus]
  );
  const todayEvent = useMemo(() => getStoryEventForDay(day, difficulty), [day, difficulty]);
  const todayDecision = useMemo(
    () => dayChoices.find((c) => c.day === day),
    [dayChoices, day]
  );

  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [selectedRotation, setSelectedRotation] = useState<TaskRotation>(0);
  const [toast, setToast] = useState<string | null>(null);

  // Tactile mini-interaction modals
  const [cashPending, setCashPending] = useState<{
    task: TaskPiece;
    row: number;
    col: number;
    rotation: TaskRotation;
  } | null>(null);
  const [repairModalOpen, setRepairModalOpen] = useState(false);
  const [borrowModalOpen, setBorrowModalOpen] = useState(false);
  const [activeInterruption, setActiveInterruption] = useState<InterruptionEvent | null>(null);

  // Morning Story Slip modal opens automatically until player makes today's decision
  const [storyModalOpen, setStoryModalOpen] = useState<boolean>(!activeDayChoiceDone);

  // Ensure a fresh day turning over opens its Morning Story Slip automatically
  useEffect(() => {
    if (!activeDayChoiceDone) {
      setStoryModalOpen(true);
    }
  }, [day, activeDayChoiceDone]);

  // Interaction polish states
  const [lastPlacedTaskId, setLastPlacedTaskId] = useState<string | null>(null);
  const [invalidShakeCells, setInvalidShakeCells] = useState<Set<string>>(new Set());
  const [invalidShakeTick, setInvalidShakeTick] = useState<number>(0);
  const [threadPulseKey, setThreadPulseKey] = useState<number>(0);
  const [tomorrowPulse, setTomorrowPulse] = useState<boolean>(false);

  // End-of-day transition states
  const [summaryModal, setSummaryModal] = useState<DaySummaryData | null>(null);
  const [pendingDayCommit, setPendingDayCommit] = useState<{
    record: DayRecord;
    nextEnergyCap: number;
    incomingTasks: TaskPiece[];
    nextDay: number;
    hungryTomorrow: boolean;
    printedAfter: boolean;
    nextEnergyDebtStreak: number;
    nextStudyPostponeCount: number;
    nextPhoneStatus: PhoneStatus;
    nextDebt: number;
  } | null>(null);
  const [turningPage, setTurningPage] = useState<boolean>(false);
  const [turningFromDay, setTurningFromDay] = useState<number | null>(null);

  // Red thread SVG measurement
  const stageRef = useRef<HTMLDivElement>(null);
  const notebookAnchorRef = useRef<HTMLDivElement>(null);
  const tomorrowAnchorRef = useRef<HTMLDivElement>(null);
  const [threadGeo, setThreadGeo] = useState<{
    d: string;
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  } | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Live preview of today's effects on budget, energy, and readiness
  const placedTaskIds = useMemo(
    () => new Set(placedTasks.map((p) => p.taskId)),
    [placedTasks]
  );
  const deferredTaskIds = useMemo(() => new Set(deferredIds), [deferredIds]);
  const refusedTaskIds = useMemo(() => new Set(refusedIds), [refusedIds]);

  const liveEffects = useMemo(
    () =>
      computeDailyEffects({
        tasks: dayTasks,
        placedTaskIds,
        deferredTaskIds,
        refusedTaskIds,
        currentReadiness: examReadiness,
        currentRaviTrust: raviTrust,
        currentMeeraTrust: meeraTrust,
        currentEnergyCap: energyCap,
        difficulty,
        hungry,
        printed,
        forceTomorrowCapDelta: todayDecision?.choiceId === 'd3_take_shift' ? -1 : 0,
        applyNightlyDecay: false,
        day,
        priorStudyPostpones: studyPostponeCount,
        priorEnergyDebtStreak: energyDebtStreak,
      }),
    [
      dayTasks,
      placedTaskIds,
      deferredTaskIds,
      refusedTaskIds,
      examReadiness,
      raviTrust,
      meeraTrust,
      energyCap,
      difficulty,
      hungry,
      printed,
      todayDecision?.choiceId,
      day,
      studyPostponeCount,
      energyDebtStreak,
    ]
  );

  const displayMoney = Math.max(0, carryBudget + liveEffects.earnedMoney - liveEffects.spentMoney);
  const displayEnergy = liveEffects.energyRemaining;

  const placedCellsCount = useMemo(() => {
    let count = 0;
    for (const p of placedTasks) {
      const t = dayTasks.find((x) => x.id === p.taskId);
      if (t) count += t.shape.length;
    }
    return count;
  }, [placedTasks, dayTasks]);

  const { examFeePaid, examFeeAmount } = useMemo(() => {
    for (const rec of dayRecords) {
      const prevFee = rec.completedTasks.find((t) => t.category === 'exam_fee');
      if (prevFee) {
        return { examFeePaid: true, examFeeAmount: prevFee.costValue || cfg.feeStandard };
      }
    }
    const todayFee = dayTasks.find((t) => t.category === 'exam_fee');
    if (todayFee && placedTaskIds.has(todayFee.id)) {
      return { examFeePaid: true, examFeeAmount: todayFee.costValue || cfg.feeStandard };
    }
    return { examFeePaid: false, examFeeAmount: todayFee?.costValue || cfg.feeStandard };
  }, [dayRecords, dayTasks, placedTaskIds, cfg.feeStandard]);

  const rentPaid = useMemo(() => {
    for (const rec of dayRecords) {
      if (rec.completedTasks.some((t) => t.category === 'rent')) return true;
    }
    const todayRent = dayTasks.find((t) => t.category === 'rent');
    return Boolean(todayRent && placedTaskIds.has(todayRent.id));
  }, [dayRecords, dayTasks, placedTaskIds]);

  const expectedExamFeeDue = useMemo(() => {
    if (examFeePaid) return examFeeAmount;
    const todayFee = dayTasks.find((t) => t.category === 'exam_fee');
    if (todayFee) return todayFee.costValue;
    if (storyFlags.includes('helped_meera_d5') && phoneStatus !== 'broken') {
      return cfg.feeEarlyBird;
    }
    return cfg.feeStandard;
  }, [examFeePaid, examFeeAmount, dayTasks, storyFlags, phoneStatus, cfg.feeEarlyBird, cfg.feeStandard]);

  const hasRaviDoorPacket = useMemo(
    () => day >= 5 && (storyFlags.includes('ravi_birthday_kept') || raviTrust >= 2),
    [day, storyFlags, raviTrust]
  );

  const hasDoorNote = useMemo(
    () => day === 5 && !interruptionEventsSeen.includes('int_d5_door_note'),
    [day, interruptionEventsSeen]
  );

  const hasDueTodayUnhandled = useMemo(
    () =>
      dayTasks.some(
        (t) =>
          t.dueDay === day &&
          !placedTaskIds.has(t.id) &&
          !refusedTaskIds.has(t.id) &&
          !deferredTaskIds.has(t.id)
      ),
    [dayTasks, day, placedTaskIds, refusedTaskIds, deferredTaskIds]
  );

  const urgencyLevel = useMemo(() => {
    let level = 0;
    if (displayEnergy <= 1) level += 0.4;
    if (hungry) level += 0.25;
    if (debt > 0 && day >= 5) level += 0.25;
    if (hasDueTodayUnhandled) level += 0.35;
    if (hasPowerCut) level += 0.2;
    return Math.min(1, level);
  }, [displayEnergy, hungry, debt, day, hasDueTodayUnhandled, hasPowerCut]);

  // Subtle ambient rain sound on rainy mornings (Day 3 & Day 6)
  useEffect(() => {
    if (!dayIsRainy || !soundEnabled) return;
    playRainBurst(true);
  }, [day, dayIsRainy, soundEnabled]);

  // Keyboard shortcut: press R to rotate the selected piece 90° clockwise
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'r' && e.key !== 'R') return;
      if (storyModalOpen || repairModalOpen || cashPending || borrowModalOpen || activeInterruption || summaryModal) {
        return;
      }
      if (!selectedTaskId) return;
      setSelectedRotation((prev) => (((prev + 90) % 360) as TaskRotation));
      playPaperRustle(soundEnabled);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    selectedTaskId,
    storyModalOpen,
    repairModalOpen,
    cashPending,
    borrowModalOpen,
    activeInterruption,
    summaryModal,
    soundEnabled,
  ]);

  // Subtle stress clock tick when deadlines or exhaustion tighten
  useEffect(() => {
    if (!soundEnabled || roomInspectMode) return;
    if (storyModalOpen || repairModalOpen || cashPending || borrowModalOpen || activeInterruption || summaryModal) {
      return;
    }
    if (urgencyLevel < 0.35) return;
    const ms = urgencyLevel >= 0.7 ? 1150 : 1850;
    const id = window.setInterval(() => {
      playClockTick(true, urgencyLevel >= 0.7);
    }, ms);
    return () => window.clearInterval(id);
  }, [
    soundEnabled,
    roomInspectMode,
    urgencyLevel,
    storyModalOpen,
    repairModalOpen,
    cashPending,
    borrowModalOpen,
    activeInterruption,
    summaryModal,
  ]);

  // Push live state to the persistent 3D Hostel Room 203 scene
  useEffect(() => {
    onRoomTelemetry?.({
      day,
      money: displayMoney,
      energy: displayEnergy,
      energyMax: energyCap,
      readiness: liveEffects.nextReadiness,
      raviTrust: liveEffects.nextRaviTrust,
      meeraTrust: liveEffects.nextMeeraTrust,
      phoneStatus,
      deferredCount: deferredIds.length,
      placedCellsCount,
      examFeePaid,
      examFeeAmount,
      hasRaviDoorPacket,
      hungry,
      isRaining: dayIsRainy,
      powerCut: hasPowerCut,
      debt,
      urgencyLevel,
      hasDoorNote,
    });
  }, [
    onRoomTelemetry,
    day,
    displayMoney,
    displayEnergy,
    energyCap,
    liveEffects.nextReadiness,
    liveEffects.nextRaviTrust,
    liveEffects.nextMeeraTrust,
    phoneStatus,
    deferredIds.length,
    placedCellsCount,
    examFeePaid,
    examFeeAmount,
    hasRaviDoorPacket,
    hungry,
    dayIsRainy,
    hasPowerCut,
    debt,
    urgencyLevel,
    hasDoorNote,
  ]);

  const deferredTasks = useMemo(
    () => dayTasks.filter((t) => deferredTaskIds.has(t.id)),
    [dayTasks, deferredTaskIds]
  );

  // Red thread geometry
  useLayoutEffect(() => {
    const updateThread = () => {
      const stage = stageRef.current;
      const a = notebookAnchorRef.current;
      const b = tomorrowAnchorRef.current;
      if (!stage || !a || !b || window.innerWidth < 1024) {
        setThreadGeo(null);
        return;
      }

      const stageRect = stage.getBoundingClientRect();
      const aRect = a.getBoundingClientRect();
      const bRect = b.getBoundingClientRect();

      const x1 = aRect.right - stageRect.left;
      const y1 = aRect.top + aRect.height * 0.42 - stageRect.top;
      const x2 = bRect.left - stageRect.left;
      const y2 = bRect.top + 42 - stageRect.top;

      const midX = (x1 + x2) / 2;
      const sag = Math.max(42, Math.abs(y2 - y1) * 0.4);
      const d = `M ${x1} ${y1} C ${midX + 18} ${y1 + sag}, ${midX - 24} ${y2 + sag * 0.35}, ${x2} ${y2}`;
      setThreadGeo({ d, x1, y1, x2, y2 });
    };

    updateThread();
    const ro = new ResizeObserver(updateThread);
    if (stageRef.current) ro.observe(stageRef.current);
    if (notebookAnchorRef.current) ro.observe(notebookAnchorRef.current);
    if (tomorrowAnchorRef.current) ro.observe(tomorrowAnchorRef.current);
    window.addEventListener('resize', updateThread);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateThread);
    };
  }, [deferredIds.length, day, selectedTaskId]);

  const triggerInvalidShake = (cells: string[]) => {
    setInvalidShakeCells(new Set(cells));
    setInvalidShakeTick((t) => t + 1);
    window.setTimeout(() => setInvalidShakeCells(new Set()), 300);
  };

  const patchSave = useCallback(
    (partial: Partial<WeekSaveState>) => {
      onUpdateSave({
        ...weekSave,
        ...partial,
      });
    },
    [onUpdateSave, weekSave]
  );

  // Trigger unexpected mid-day interruptions (Day 3 blackout / Maa call, Day 5 door slip)
  useEffect(() => {
    if (!activeDayChoiceDone || storyModalOpen || repairModalOpen || summaryModal || turningPage || activeInterruption) {
      return;
    }
    const candidate = getInterruptionForDay({
      day,
      phoneStatus,
      raviTrust,
      money: displayMoney,
      seenIds: interruptionEventsSeen,
    });
    if (!candidate) return;

    const timer = window.setTimeout(() => {
      if (candidate.kind === 'power_cut') {
        playBreakerClick(soundEnabled);
        patchSave({ hasPowerCut: true });
      } else if (candidate.kind === 'note' || candidate.kind === 'door') {
        playDoorKnock(soundEnabled);
      }
      setActiveInterruption(candidate);
    }, 950);
    return () => window.clearTimeout(timer);
  }, [
    activeDayChoiceDone,
    storyModalOpen,
    repairModalOpen,
    summaryModal,
    turningPage,
    activeInterruption,
    day,
    phoneStatus,
    raviTrust,
    displayMoney,
    interruptionEventsSeen,
    soundEnabled,
    patchSave,
  ]);

  const handleInterruptionChoice = (choice: InterruptionChoice) => {
    if (!activeInterruption) return;
    const nextBudget = Math.max(0, carryBudget + (choice.moneyDelta ?? 0));
    const nextReadiness = clampReadiness(examReadiness + (choice.readinessDelta ?? 0));
    const nextRavi = clampTrust(raviTrust + (choice.raviTrustDelta ?? 0));
    const nextMeera = clampTrust(meeraTrust + (choice.meeraTrustDelta ?? 0));
    const nextEnergyCap = Math.min(
      cfg.maxEnergy,
      Math.max(1, energyCap + (choice.energyCapDelta ?? 0))
    );
    const nextFlags = choice.flag
      ? Array.from(new Set([...storyFlags, choice.flag]))
      : storyFlags;
    const nextSeen = Array.from(new Set([...interruptionEventsSeen, activeInterruption.id]));

    patchSave({
      carryBudget: nextBudget,
      examReadiness: nextReadiness,
      raviTrust: nextRavi,
      meeraTrust: nextMeera,
      energyCap: nextEnergyCap,
      storyFlags: nextFlags,
      interruptionEventsSeen: nextSeen,
    });
  };

  const handleBorrow = (source: 'ravi' | 'shop') => {
    if (debt > 0) return;
    const totalOwed = source === 'shop' ? cfg.borrowLimit + cfg.borrowShopInterest : cfg.borrowLimit;
    playNoteSnap(soundEnabled);
    onThreadPulse?.();
    patchSave({
      carryBudget: carryBudget + cfg.borrowLimit,
      debt: totalOwed,
      debtSource: source,
      debtDueDay: 7,
      raviTrust: source === 'ravi' ? clampTrust(raviTrust - 1) : raviTrust,
      storyFlags: Array.from(new Set([...storyFlags, `borrowed_${source}`])),
    });
    setBorrowModalOpen(false);
    showToast(
      source === 'ravi'
        ? `Borrowed ₹${cfg.borrowLimit} from Ravi (repay Sunday).`
        : `Shop advance +₹${cfg.borrowLimit} (repay ₹${totalOwed}, ledger added Sat).`
    );
  };

  const handleRepayDebt = () => {
    if (debt <= 0 || carryBudget < debt) return;
    playNoteSnap(soundEnabled);
    patchSave({
      carryBudget: carryBudget - debt,
      debt: 0,
      debtSource: 'none',
      storyFlags: Array.from(new Set([...storyFlags, 'debt_repaid'])),
    });
    setBorrowModalOpen(false);
    showToast(`Debt repaid (₹${debt}) — IOU unpinned from corkboard.`);
  };

  // Morning Story Decision Handler — mutates real money, readiness, relationships, phone, energy cap & tasks!
  const handleStoryChoice = (choice: StoryChoice) => {
    if (activeDayChoiceDone) return;
    playSoftChime(soundEnabled);

    const nextBudget = Math.max(0, carryBudget + (choice.moneyDelta ?? 0));
    const nextReadiness = clampReadiness(examReadiness + (choice.readinessDelta ?? 0));
    const nextRavi = clampTrust(raviTrust + (choice.raviTrustDelta ?? 0));
    const nextMeera = clampTrust(meeraTrust + (choice.meeraTrustDelta ?? 0));
    const nextPhone = choice.phoneStatusAfter ?? phoneStatus;
    // Day 3 canteen shift drains TOMORROW'S energy cap at sleep time, not Day 3 morning
    const immediateEnergyCapDelta =
      choice.id === 'd3_take_shift' ? 0 : choice.energyCapDelta ?? 0;
    const nextEnergyCap = Math.min(
      cfg.maxEnergy,
      Math.max(1, energyCap + immediateEnergyCapDelta)
    );
    const nextFlags = choice.addFlag
      ? Array.from(new Set([...storyFlags, choice.addFlag]))
      : storyFlags;

    const spawned: TaskPiece[] = (choice.spawnTasks ?? []).map((tpl, idx) => ({
      ...tpl,
      id: `d${day}-evt-${choice.id}-${idx}`,
      originDay: day,
    }));

    // Day 6 queue choice directly adjusts today's EXAM FEE block size/cost on the grid
    let updatedTasks = [...dayTasks, ...spawned];
    if (day === 6 && choice.id === 'd6_wait_afternoon') {
      updatedTasks = updatedTasks.map((t) =>
        t.category === 'exam_fee'
          ? {
              ...t,
              cellCount: 2,
              cellsLabel: 'Two cells',
              shape: [
                { row: 0, col: 0 },
                { row: 0, col: 1 },
              ],
              note: 'Afternoon queue doubled the counter wait.',
            }
          : t
      );
    }

    const decisionRecord: DayDecisionRecord = {
      day,
      eventTitle: todayEvent.title,
      choiceId: choice.id,
      choiceLabel: choice.label,
      speaker: todayEvent.speaker,
      feedbackLine: choice.feedbackLine,
      moneyDelta: choice.moneyDelta ?? 0,
    };

    patchSave({
      carryBudget: nextBudget,
      examReadiness: nextReadiness,
      raviTrust: nextRavi,
      meeraTrust: nextMeera,
      phoneStatus: nextPhone,
      energyCap: nextEnergyCap,
      storyFlags: nextFlags,
      dayTasks: updatedTasks.slice(0, 5),
      dayChoices: [...dayChoices.filter((c) => c.day !== day), decisionRecord],
      activeDayChoiceDone: true,
    });

    // Launch interactive cracked-screen repair mini-interaction on Day 2!
    if (choice.id === 'd2_fix_phone') {
      setStoryModalOpen(false);
      setRepairModalOpen(true);
    }
  };

  const handleSelectTask = (taskId: string) => {
    playPaperRustle(soundEnabled);
    setSelectedRotation(0);
    setSelectedTaskId((prev) => (prev === taskId ? null : taskId));
  };

  const handleRotateSelected = () => {
    if (!selectedTaskId) {
      showToast('Pick a cutout first, then press R to rotate.');
      return;
    }
    playPaperRustle(soundEnabled);
    setSelectedRotation((prev) => (((prev + 90) % 360) as TaskRotation));
  };

  const commitTaskPlacement = (
    task: TaskPiece,
    row: number,
    col: number,
    rotation: TaskRotation
  ) => {
    patchSave({
      placedTasks: [
        ...placedTasks.filter((p) => p.taskId !== task.id),
        { taskId: task.id, anchorRow: row, anchorCol: col, rotation },
      ],
      deferredIds: deferredIds.filter((id) => id !== task.id),
      refusedIds: refusedIds.filter((id) => id !== task.id),
    });
    setLastPlacedTaskId(task.id);
    window.setTimeout(() => setLastPlacedTaskId(null), 260);
    setSelectedTaskId(null);
    setSelectedRotation(0);
    if (task.category === 'exam_fee') {
      playStampThunk(soundEnabled);
      onStampPulse?.();
    } else {
      playWoodTap(soundEnabled);
    }
    showToast(task.onCompleteText ? `${task.title}: ${task.onCompleteText}` : `${task.title} placed.`);
  };

  const handleCellClick = (row: number, col: number) => {
    if (!selectedTaskId) {
      playWoodTap(soundEnabled);
      triggerInvalidShake([`${row},${col}`]);
      showToast('Pick a cutout from Today’s Tasks first.');
      return;
    }

    const task = dayTasks.find((t) => t.id === selectedTaskId);
    if (!task) return;

    const alreadyPlaced = placedTasks.some((p) => p.taskId === task.id);
    if (!alreadyPlaced && task.costValue > displayMoney) {
      playWoodTap(soundEnabled);
      triggerInvalidShake([`${row},${col}`]);
      showToast(`Not enough cash for ${task.title} (${task.costLabel}) — try IOU ledger.`);
      return;
    }
    if (!alreadyPlaced && task.energyCost > displayEnergy) {
      playWoodTap(soundEnabled);
      triggerInvalidShake([`${row},${col}`]);
      showToast(`Out of energy for ${task.title} — lift a piece, rest, or push one to Kal.`);
      return;
    }

    const occupiedByOther = new Set<string>();
    placedTasks.forEach((p) => {
      if (p.taskId === task.id) return;
      const t = dayTasks.find((x) => x.id === p.taskId);
      if (!t) return;
      rotateShape(t.shape, p.rotation ?? 0).forEach((offset) => {
        occupiedByOther.add(`${p.anchorRow + offset.row},${p.anchorCol + offset.col}`);
      });
    });

    const extraSet = new Set(extraBlockedCells.map((c) => `${c.row},${c.col}`));
    const rotatedShape = rotateShape(task.shape, selectedRotation);

    const attemptedKeys: string[] = [];
    const fits = rotatedShape.every((offset) => {
      const r = row + offset.row;
      const c = col + offset.col;
      if (r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE) {
        attemptedKeys.push(`${r},${c}`);
      }
      if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE) return false;
      const inFixed =
        r >= fixedBlock.row &&
        r < fixedBlock.row + fixedBlock.rowSpan &&
        c >= fixedBlock.col &&
        c < fixedBlock.col + fixedBlock.colSpan;
      return !inFixed && !extraSet.has(`${r},${c}`) && !occupiedByOther.has(`${r},${c}`);
    });

    if (!fits) {
      playWoodTap(soundEnabled);
      triggerInvalidShake(attemptedKeys.length ? attemptedKeys : [`${row},${col}`]);
      showToast(`${task.title} won’t fit — press R to rotate.`);
      return;
    }

    const cat = inferTaskCategory(task);
    if (
      !alreadyPlaced &&
      (task.costValue >= 80 || cat === 'exam_fee' || cat === 'rent')
    ) {
      playNoteSnap(soundEnabled);
      setCashPending({ task, row, col, rotation: selectedRotation });
      return;
    }

    commitTaskPlacement(task, row, col, selectedRotation);
  };

  const handleRemovePlaced = (taskId: string) => {
    const task = dayTasks.find((t) => t.id === taskId);
    patchSave({
      placedTasks: placedTasks.filter((p) => p.taskId !== taskId),
    });
    setSelectedTaskId(taskId);
    playPaperRustle(soundEnabled);
    if (task) showToast(`Picked up ${task.title}.`);
  };

  const handlePushToKal = () => {
    if (!selectedTaskId) {
      playPaperRustle(soundEnabled);
      showToast('Select a task to push across the red thread.');
      return;
    }
    const task = dayTasks.find((t) => t.id === selectedTaskId);
    if (!task) return;
    if (day >= TOTAL_DAYS) {
      playWoodTap(soundEnabled);
      showToast('Sunday is the final page — place or refuse instead.');
      return;
    }
    patchSave({
      placedTasks: placedTasks.filter((p) => p.taskId !== task.id),
      refusedIds: refusedIds.filter((id) => id !== task.id),
      deferredIds: deferredIds.includes(task.id) ? deferredIds : [...deferredIds, task.id],
    });
    setSelectedTaskId(null);

    setThreadPulseKey((k) => k + 1);
    setTomorrowPulse(false);
    window.requestAnimationFrame(() => setTomorrowPulse(true));
    window.setTimeout(() => setTomorrowPulse(false), 850);

    playThreadTwang(soundEnabled);
    onThreadPulse?.();
    showToast(`${task.title} pushed to Kal — returns bigger tomorrow.`);
  };

  const handleRefuse = () => {
    if (!selectedTaskId) {
      playPaperRustle(soundEnabled);
      showToast('Select a task to refuse it for today.');
      return;
    }
    const task = dayTasks.find((t) => t.id === selectedTaskId);
    if (!task) return;
    patchSave({
      placedTasks: placedTasks.filter((p) => p.taskId !== task.id),
      deferredIds: deferredIds.filter((id) => id !== task.id),
      refusedIds: refusedIds.includes(task.id) ? refusedIds : [...refusedIds, task.id],
    });
    setSelectedTaskId(null);
    playWoodTap(soundEnabled);
    showToast(
      task.onRefuseText ? `${task.title} refused (${task.onRefuseText})` : `${task.title} refused.`
    );
  };

  const handleSleepEndDay = () => {
    const built = buildDayRecord({
      day,
      startBudget: carryBudget,
      tasks: dayTasks,
      placedTaskIds,
      deferredTaskIds,
      refusedTaskIds,
      energyMax: energyCap,
      readinessBefore: examReadiness,
      raviTrustBefore: raviTrust,
      meeraTrustBefore: meeraTrust,
      difficulty,
      hungry,
      printed,
      priorStudyPostpones: studyPostponeCount,
      priorEnergyDebtStreak: energyDebtStreak,
      decision: todayDecision,
    });

    const nextPhoneStatus: PhoneStatus = built.phoneRestored
      ? 'repaired'
      : phoneStatus === 'temp' && day >= 5
      ? 'broken'
      : phoneStatus;

    // Shop debt compounds overdue interest on Day 6 night entering Sunday
    const shopOverdueAdded = day === 6 && debt > 0 && debtSource === 'shop' ? cfg.shopOverdueFee : 0;
    const nextDebt = debt + shopOverdueAdded;

    const priorSkippedMeals = dayRecords.reduce((sum, r) => {
      const all = [...r.completedTasks, ...r.deferredTasks, ...r.refusedTasks, ...r.unhandledTasks];
      return sum + (all.some((t) => t.category === 'food') && !r.completedTasks.some((t) => t.category === 'food') ? 1 : 0);
    }, 0);
    const todayHadFood = dayTasks.some((t) => inferTaskCategory(t) === 'food');
    const todaySkippedFood = todayHadFood && !dayTasks.some((t) => inferTaskCategory(t) === 'food' && placedTaskIds.has(t.id));
    const totalMealsSkipped = priorSkippedMeals + (todaySkippedFood ? 1 : 0);

    // Check real mid-week failure conditions — zero secret rescues!
    const earlyFailure = evaluateEarlyFailure({
      day,
      difficulty,
      records: dayRecords,
      latestRecord: built.record,
      dayTasks,
      placedTaskIds,
      refusedTaskIds,
      deferredTaskIds,
      dayChoices,
      storyFlags,
      debt: nextDebt,
      debtSource,
      phoneStatus: nextPhoneStatus,
      printed: built.printedAfter,
      nextEnergyCap: built.nextEnergyCap,
      energyDebtStreak: built.nextEnergyDebtStreak,
      studyPostponeCount: built.nextStudyPostponeCount,
      totalMealsSkipped,
    });

    if (earlyFailure) {
      const completedRecords = [
        ...dayRecords.filter((r) => r.day !== built.record.day),
        built.record,
      ].sort((a, b) => a.day - b.day);
      playStampThunk(soundEnabled);
      onFinishWeek(completedRecords, {
        finalBudget: built.record.endBudget,
        finalReadiness: built.record.readinessAfter,
        finalRaviTrust: built.record.raviTrustAfter,
        finalMeeraTrust: built.record.meeraTrustAfter,
        debtRemaining: nextDebt,
        debtSource,
        earlyFailure,
        phoneStatus: nextPhoneStatus,
      });
      return;
    }

    if (day >= TOTAL_DAYS) {
      const unpaidRaviPenalty = nextDebt > 0 && debtSource === 'ravi' ? -2 : 0;
      const finalRavi = clampTrust(built.record.raviTrustAfter + unpaidRaviPenalty);
      const finalRecord: DayRecord = {
        ...built.record,
        raviTrustAfter: finalRavi,
      };
      const completedRecords = [
        ...dayRecords.filter((r) => r.day !== finalRecord.day),
        finalRecord,
      ].sort((a, b) => a.day - b.day);

      playSoftChime(soundEnabled);
      onFinishWeek(completedRecords, {
        finalBudget: finalRecord.endBudget,
        finalReadiness: finalRecord.readinessAfter,
        finalRaviTrust: finalRavi,
        finalMeeraTrust: finalRecord.meeraTrustAfter,
        debtRemaining: nextDebt,
        debtSource,
        phoneStatus: nextPhoneStatus,
      });
      return;
    }

    const nextDay = day + 1;
    const incomingTasks = buildIncomingTasksForDay({
      nextDay,
      deferredTasks,
      raviTrust: built.record.raviTrustAfter,
      meeraTrust: built.record.meeraTrustAfter,
      phoneStatus: nextPhoneStatus,
      storyFlags,
      difficulty,
      printed: built.printedAfter,
    });

    const reaction = getCharacterReaction({
      day,
      raviTrust: built.record.raviTrustAfter,
      meeraTrust: built.record.meeraTrustAfter,
      record: built.record,
    });

    setPendingDayCommit({
      record: built.record,
      nextEnergyCap: built.nextEnergyCap,
      incomingTasks,
      nextDay,
      hungryTomorrow: built.hungryTomorrow,
      printedAfter: built.printedAfter,
      nextEnergyDebtStreak: built.nextEnergyDebtStreak,
      nextStudyPostponeCount: built.nextStudyPostponeCount,
      nextPhoneStatus,
      nextDebt,
    });

    const warnings: string[] = [];
    if (built.hungryTomorrow) {
      warnings.push('Skipping Food triggers Hungry Fog tomorrow (-1 energy cap & 0.7× study).');
    }
    if (built.nextEnergyDebtStreak >= cfg.burnoutStreakLimit - 1) {
      warnings.push(`Exhaustion danger: ${built.nextEnergyDebtStreak}/${cfg.burnoutStreakLimit} neglected nights — one more triggers collapse.`);
    }
    if (!built.printedAfter && day >= 3 && day < 7) {
      warnings.push('No printed notes yet — study blocks run at 0.8× until Printing is done.');
    }
    if (phoneStatus === 'temp' && day === 4) {
      warnings.push(`Temporary phone tape peels off Friday — reseal (₹${cfg.phoneResealCost}) to keep early-bird fee.`);
    }
    if (shopOverdueAdded > 0) {
      warnings.push(`Hostel shop debt overdue: +₹${shopOverdueAdded} interest added (now ₹${nextDebt}).`);
    }
    if (built.nextStudyPostponeCount >= 2) {
      warnings.push(`Study postponed ${built.nextStudyPostponeCount}× — future deferrals carry harsher penalties.`);
    }
    for (const t of dayTasks) {
      if (t.dueDay === day && !placedTaskIds.has(t.id) && !refusedTaskIds.has(t.id)) {
        warnings.push(`${t.title} is due today — leaving it adds tomorrow's penalty.`);
      }
    }
    if (built.record.energyRemaining === 0 && !warnings.some((w) => w.includes('Hungry'))) {
      warnings.push(`0 energy left — Day 0${nextDay} opens at ${built.nextEnergyCap}/${cfg.maxEnergy} energy.`);
    }

    playLampClick(soundEnabled);
    playPaperRustle(soundEnabled);
    setSummaryModal({
      day,
      nextDay,
      solvedCount: built.record.completedTasks.length,
      completedTitles: built.record.completedTasks.map((t) => t.title),
      spentMoney: built.record.spentMoney,
      earnedMoney: built.record.earnedMoney,
      readinessDelta: built.readinessDelta,
      nextReadiness: built.record.readinessAfter,
      deferredTasks,
      refusedTitles: built.record.refusedTasks.map((t) => t.title),
      remainingMoney: built.record.endBudget,
      remainingEnergy: built.record.energyRemaining,
      tomorrowEnergyCap: built.nextEnergyCap,
      exhaustedWarning: built.exhaustedWarning,
      affectedLine: reaction.line,
      affectedSpeaker: reaction.speaker,
      tomorrowTeaser: DAY_TEASERS[day] ?? 'Another morning waits.',
      incomingTasks,
      warnings,
    });
  };

  const handleConfirmTurnPage = () => {
    if (!pendingDayCommit) return;
    const commit = pendingDayCommit;
    const updatedRecords = [
      ...dayRecords.filter((r) => r.day !== commit.record.day),
      commit.record,
    ].sort((a, b) => a.day - b.day);

    setSummaryModal(null);
    setPendingDayCommit(null);
    setTurningFromDay(day);
    setTurningPage(true);
    playPaperRustle(soundEnabled);

    window.setTimeout(() => {
      onUpdateSave({
        ...weekSave,
        status: 'in_progress',
        difficulty,
        day: commit.nextDay,
        carryBudget: commit.record.endBudget,
        examReadiness: commit.record.readinessAfter,
        raviTrust: commit.record.raviTrustAfter,
        meeraTrust: commit.record.meeraTrustAfter,
        energyCap: commit.nextEnergyCap,
        hungry: commit.hungryTomorrow,
        printed: commit.printedAfter,
        energyDebtStreak: commit.nextEnergyDebtStreak,
        studyPostponeCount: commit.nextStudyPostponeCount,
        phoneStatus: commit.nextPhoneStatus,
        debt: commit.nextDebt,
        hasPowerCut: false,
        isRaining: isDayRainy(commit.nextDay),
        activeDayChoiceDone: false,
        dayTasks: commit.incomingTasks,
        placedTasks: [],
        deferredIds: [],
        refusedIds: [],
        dayRecords: updatedRecords,
      });
      setSelectedTaskId(null);
      setSelectedRotation(0);
    }, 180);

    window.setTimeout(() => {
      setTurningPage(false);
      setTurningFromDay(null);
      setStoryModalOpen(true);
      playSoftChime(soundEnabled);
    }, 700);
  };

  if (roomInspectMode) {
    return null;
  }

  return (
    <div className="pointer-events-auto flex min-h-screen min-h-[100dvh] w-full flex-col">
      <GameHUD
        day={day}
        money={displayMoney}
        energy={displayEnergy}
        energyMax={energyCap}
        examReadiness={liveEffects.nextReadiness}
        difficulty={difficulty}
        hungry={hungry}
        debt={debt}
        onOpenBorrow={() => {
          playPaperRustle(soundEnabled);
          setBorrowModalOpen(true);
        }}
        view3dEnabled={view3dEnabled}
        onToggleRoomView={onToggleRoomView}
        onLogoClick={onReturnTitle}
        onOpenNote={() => {
          playPaperRustle(soundEnabled);
          setStoryModalOpen(true);
        }}
        onOpenSettings={onOpenSettings}
      />

      <main className="relative flex flex-1 flex-col items-center justify-center px-3 py-2.5 sm:px-6 sm:py-3 lg:min-h-0">
        {!view3dEnabled && (
          <WoodenPencilProp
            className="hidden xl:block xl:fixed xl:bottom-6 xl:left-6 xl:w-44"
            style={{ transform: 'rotate(-8deg)' }}
          />
        )}

        <div
          ref={stageRef}
          className="relative mx-auto flex w-full max-w-[1140px] flex-col items-stretch gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_336px] lg:items-center lg:justify-center lg:gap-14 xl:gap-20"
        >
          {threadGeo && (
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20 hidden h-full w-full overflow-visible lg:block"
            >
              <path
                d={threadGeo.d}
                fill="none"
                stroke="rgba(22, 11, 5, 0.44)"
                strokeWidth="4"
                strokeLinecap="round"
                transform="translate(0, 7)"
              />
              <path
                d={threadGeo.d}
                fill="none"
                stroke="#B8323A"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
              <path
                d={threadGeo.d}
                fill="none"
                stroke="rgba(255, 206, 208, 0.48)"
                strokeWidth="0.9"
                strokeDasharray="3.5 5"
              />
              <circle
                cx={threadGeo.x1}
                cy={threadGeo.y1}
                r="4"
                fill="none"
                stroke="#8F2229"
                strokeWidth="1.5"
              />
              <circle
                cx={threadGeo.x2}
                cy={threadGeo.y2}
                r="4"
                fill="none"
                stroke="#8F2229"
                strokeWidth="1.5"
              />
              {threadPulseKey > 0 && (
                <path
                  key={threadPulseKey}
                  d={threadGeo.d}
                  fill="none"
                  stroke="#FFD2CC"
                  strokeWidth="3.6"
                  strokeLinecap="round"
                  className="kal-thread-pulse"
                />
              )}
            </svg>
          )}

          {/* CENTER: Spiral Notebook with dynamic per-day schedule */}
          <div
            ref={notebookAnchorRef}
            className="kal-notebook-fit mx-auto lg:mx-0 lg:justify-self-end"
            style={{ transform: 'rotate(-0.4deg)' }}
          >
            <Notebook
              day={day}
              fixedBlock={fixedBlock}
              extraBlockedCells={extraBlockedCells}
              targetReadiness={cfg.targetReadiness}
              tasks={dayTasks}
              placedTasks={placedTasks}
              selectedTaskId={selectedTaskId}
              selectedRotation={selectedRotation}
              lastPlacedTaskId={lastPlacedTaskId}
              invalidShakeCells={invalidShakeCells}
              invalidShakeTick={invalidShakeTick}
              turningPage={turningPage}
              turningFromDay={turningFromDay}
              onCellClick={handleCellClick}
              onRemovePlaced={handleRemovePlaced}
            />
          </div>

          <div aria-hidden="true" className="flex justify-center -my-2 lg:hidden">
            <div className="h-5 w-[2.5px] rounded-full bg-[#C93D45]/90 shadow-sm" />
          </div>

          {/* RIGHT: Task Tray with Consequence Card + Tomorrow Slip */}
          <div className="flex w-full flex-col gap-3 sm:gap-3.5">
            <TaskTray
              tasks={dayTasks}
              selectedTaskId={selectedTaskId}
              remainingMoney={displayMoney}
              remainingEnergy={displayEnergy}
              raviTrust={liveEffects.nextRaviTrust}
              meeraTrust={liveEffects.nextMeeraTrust}
              phoneStatus={phoneStatus}
              hungry={hungry}
              printed={liveEffects.printedAfter}
              placedTaskIds={placedTaskIds}
              deferredTaskIds={deferredTaskIds}
              refusedTaskIds={refusedTaskIds}
              onSelectTask={handleSelectTask}
            />

            <div ref={tomorrowAnchorRef}>
              <TomorrowPanel
                currentDay={day}
                deferredTasks={deferredTasks}
                storyFlags={storyFlags}
                phoneStatus={phoneStatus}
                raviTrust={liveEffects.nextRaviTrust}
                meeraTrust={liveEffects.nextMeeraTrust}
                tomorrowEnergyCap={liveEffects.nextEnergyCap}
                pulseActive={tomorrowPulse}
                currentMoney={displayMoney}
                readiness={liveEffects.nextReadiness}
                targetReadiness={cfg.targetReadiness}
                examFeePaid={examFeePaid}
                examFeeDue={expectedExamFeeDue}
                rentPaid={rentPaid}
                rentDue={cfg.rentCost}
                debt={debt}
              />
            </div>
          </div>
        </div>
      </main>

      <GameActions
        hasSelectedTask={selectedTaskId !== null}
        isFinalDay={day >= TOTAL_DAYS}
        hasDebt={debt > 0}
        onRotate={handleRotateSelected}
        onBorrow={() => {
          playPaperRustle(soundEnabled);
          setBorrowModalOpen(true);
        }}
        onPushToKal={handlePushToKal}
        onRefuse={handleRefuse}
        onSleepEndDay={handleSleepEndDay}
      />

      {/* Morning Story Event Slip */}
      <StoryEventModal
        key={todayEvent.day}
        open={storyModalOpen}
        event={todayEvent}
        currentBudget={displayMoney}
        raviTrust={raviTrust}
        meeraTrust={meeraTrust}
        phoneStatus={phoneStatus}
        storyFlags={storyFlags}
        existingDecision={todayDecision}
        onChoose={handleStoryChoice}
        onClose={() => setStoryModalOpen(false)}
      />

      {/* Tactile Currency Note Counter & Hall Ticket Stamp */}
      <CashCounterModal
        open={cashPending !== null}
        title={cashPending?.task.title ?? ''}
        amount={cashPending?.task.costValue ?? 0}
        walletBalance={displayMoney}
        isStampAction={cashPending ? inferTaskCategory(cashPending.task) === 'exam_fee' : false}
        soundEnabled={soundEnabled}
        onCancel={() => setCashPending(null)}
        onConfirm={() => {
          if (!cashPending) return;
          const pending = cashPending;
          setCashPending(null);
          commitTaskPlacement(pending.task, pending.row, pending.col, pending.rotation);
        }}
      />

      {/* Interactive Cracked Phone Repair */}
      <PhoneRepairModal
        open={repairModalOpen}
        cost={cfg.phoneRepairCost}
        soundEnabled={soundEnabled}
        onComplete={() => {
          setRepairModalOpen(false);
          showToast('Phone repaired — Wing 204 & early-bird alerts restored.');
        }}
      />

      {/* Mid-Day Interruption (Blackout / Maa Call / Door Note) */}
      <InterruptionModal
        event={activeInterruption}
        soundEnabled={soundEnabled}
        onChoose={handleInterruptionChoice}
        onDismiss={() => setActiveInterruption(null)}
      />

      {/* Emergency Kal Promise Borrowing Ledger */}
      <BorrowModal
        open={borrowModalOpen}
        borrowLimit={cfg.borrowLimit}
        shopInterest={cfg.borrowShopInterest}
        raviTrust={raviTrust}
        currentDebt={debt}
        currentSource={debtSource}
        currentMoney={carryBudget}
        onBorrow={handleBorrow}
        onRepay={handleRepayDebt}
        onClose={() => setBorrowModalOpen(false)}
      />

      {/* Emotional Daily Summary */}
      <EndOfDayModal
        summary={summaryModal}
        onCancel={() => {
          setSummaryModal(null);
          setPendingDayCommit(null);
        }}
        onConfirmTurnPage={handleConfirmTurnPage}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="kal-toast-note fixed bottom-[76px] left-1/2 z-40 max-w-[90vw] rounded-[4px] border border-[#795B43]/44 bg-[#FAF1DF] px-4 py-2 text-center font-display text-[13.5px] italic text-[#243B62]"
          style={{ boxShadow: 'var(--shadow-paper-slip)' }}
        >
          {toast}
        </div>
      )}
    </div>
  );
};
