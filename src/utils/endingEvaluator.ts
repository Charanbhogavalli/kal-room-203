import {
  CharacterFinalOutcome,
  ConsequenceLink,
  ConsequenceOutcome,
  DayDecisionRecord,
  DayRecord,
  DebtSource,
  DifficultyMode,
  EndingResult,
  FailureEvidence,
  FinalWeekStats,
  PhoneStatus,
  RecordedTask,
  TaskPiece,
} from '../types/game';
import { DAY_NAMES, INITIAL_BUDGET, inferTaskCategory } from '../data/prototypeData';
import { CHARACTER_META, getStoryEventForDay } from '../data/storyData';
import { getDifficultyConfig, getStudyEfficiencyMultiplier } from '../data/difficultyData';
import { buildContributingDecisions } from './survivalEngine';

export function clampReadiness(val: number): number {
  return Math.max(0, Math.min(100, Math.round(val)));
}

export function clampTrust(val: number): number {
  return Math.max(-3, Math.min(4, val));
}

export function toRecordedTask(task: TaskPiece, currentDay: number): RecordedTask {
  return {
    id: task.id,
    title: task.title,
    costValue: task.costValue,
    incomeValue:
      task.incomeValue ??
      (task.effects?.moneyDelta && task.effects.moneyDelta > 0 ? task.effects.moneyDelta : 0),
    costLabel: task.costLabel,
    cellCount: task.cellCount,
    colorKey: task.colorKey,
    category: inferTaskCategory(task),
    returnedFromKal: Boolean(task.returnedFromKal),
    grownFromCells: task.grownFromCells,
    originDay: task.originDay ?? currentDay,
    note: task.note,
  };
}

export function computeDailyEffects(params: {
  tasks: TaskPiece[];
  placedTaskIds: Set<string>;
  deferredTaskIds: Set<string>;
  refusedTaskIds: Set<string>;
  currentReadiness: number;
  currentRaviTrust: number;
  currentMeeraTrust: number;
  currentEnergyCap: number;
  difficulty?: DifficultyMode;
  hungry?: boolean;
  printed?: boolean;
  forceTomorrowCapDelta?: number;
  applyUnhandledPenalties?: boolean;
  applyNightlyDecay?: boolean;
  day?: number;
  priorStudyPostpones?: number;
  priorEnergyDebtStreak?: number;
}): {
  spentMoney: number;
  earnedMoney: number;
  readinessDelta: number;
  nextReadiness: number;
  nextRaviTrust: number;
  nextMeeraTrust: number;
  energyUsed: number;
  energyRemaining: number;
  nextEnergyCap: number;
  exhaustedWarning: boolean;
  hungryTomorrow: boolean;
  printedAfter: boolean;
  ateToday: boolean;
  nextEnergyDebtStreak: number;
  nextStudyPostponeCount: number;
  phoneRestored: boolean;
} {
  const {
    tasks,
    placedTaskIds,
    deferredTaskIds,
    refusedTaskIds,
    currentReadiness,
    currentRaviTrust,
    currentMeeraTrust,
    currentEnergyCap,
    difficulty = 'hard',
    hungry = false,
    printed = false,
    forceTomorrowCapDelta = 0,
    applyUnhandledPenalties = false,
    applyNightlyDecay = false,
    day = 1,
    priorStudyPostpones = 0,
    priorEnergyDebtStreak = 0,
  } = params;

  const cfg = getDifficultyConfig(difficulty);
  let spentMoney = 0;
  let earnedMoney = 0;
  let readinessDelta = 0;
  let raviDelta = 0;
  let meeraDelta = 0;
  let energyUsed = 0;
  let restoredTomorrow = false;
  let ateToday = false;
  let printedAfter = printed;
  let phoneRestored = false;
  let studyDeferredToday = 0;

  // Apply printing & food first if placed so efficiency preview matches intuition
  const ordered = [...tasks].sort((a, b) => {
    const ap = inferTaskCategory(a) === 'printing' ? 0 : 1;
    const bp = inferTaskCategory(b) === 'printing' ? 0 : 1;
    return ap - bp;
  });

  for (const t of ordered) {
    const cat = inferTaskCategory(t);
    if (placedTaskIds.has(t.id)) {
      spentMoney += t.costValue;
      const income =
        t.incomeValue ??
        (t.effects?.moneyDelta && t.effects.moneyDelta > 0 ? t.effects.moneyDelta : 0);
      earnedMoney += income;

      if (cat === 'food') ateToday = true;
      if (cat === 'printing') printedAfter = true;
      if (t.effects?.phoneFix) phoneRestored = true;

      const energyBefore = Math.max(0, currentEnergyCap - energyUsed);
      const isStudy = cat === 'study';
      const rawReadiness = t.effects?.readiness ?? 0;
      const { multiplier } = getStudyEfficiencyMultiplier({
        energyBefore,
        hungry,
        printed: printedAfter,
        isStudy,
      });
      readinessDelta += isStudy ? Math.round(rawReadiness * multiplier) : rawReadiness;

      raviDelta += t.effects?.raviTrust ?? 0;
      meeraDelta += t.effects?.meeraTrust ?? 0;
      energyUsed += t.energyCost;
      if ((t.effects?.energyTomorrowDelta ?? 0) > 0) restoredTomorrow = true;
    } else if (deferredTaskIds.has(t.id)) {
      let deferPen = t.deferReadinessPenalty ?? 0;
      if (cat === 'study') {
        studyDeferredToday += 1;
        // Compounding penalty when postponing studying repeatedly
        if (priorStudyPostpones + studyDeferredToday >= 2) {
          deferPen = Math.min(deferPen - 2, -5);
        }
      }
      readinessDelta += deferPen;
    } else if (refusedTaskIds.has(t.id)) {
      readinessDelta += t.refuseReadinessPenalty ?? 0;
      raviDelta += t.refuseRaviPenalty ?? 0;
      meeraDelta += t.refuseMeeraPenalty ?? 0;
    } else if (applyUnhandledPenalties) {
      if (t.isUrgent || cat === 'study' || cat === 'exam_fee') {
        readinessDelta += Math.min(-2, Math.round((t.deferReadinessPenalty ?? -4) / 2));
      }
      if (cat === 'friendship' && t.character === 'ravi') {
        raviDelta += -1;
      }
    }
  }

  // Nightly forgetting/pressure decay (never after Day 7 exam morning!)
  if (applyNightlyDecay && day < 7) {
    readinessDelta -= cfg.nightlyDecay;
  }

  const clampedUsed = Math.min(currentEnergyCap, energyUsed);
  const energyRemaining = Math.max(0, currentEnergyCap - clampedUsed);
  const hasFoodCard = tasks.some((t) => inferTaskCategory(t) === 'food');
  const hungryTomorrow = applyUnhandledPenalties && hasFoodCard ? !ateToday : hungry;

  const exhaustedWarning =
    (energyRemaining === 0 && !restoredTomorrow) ||
    forceTomorrowCapDelta < 0 ||
    (applyUnhandledPenalties && hasFoodCard && !ateToday);

  const skippedMeal = applyUnhandledPenalties && hasFoodCard && !ateToday;
  const neglectedNight = skippedMeal || (energyRemaining === 0 && !restoredTomorrow) || forceTomorrowCapDelta < 0;

  let nextEnergyCap = currentEnergyCap;
  if (forceTomorrowCapDelta < 0) {
    nextEnergyCap = Math.max(1, currentEnergyCap + forceTomorrowCapDelta);
  } else if (restoredTomorrow) {
    nextEnergyCap = Math.min(cfg.maxEnergy, currentEnergyCap + 1);
  } else if (skippedMeal) {
    nextEnergyCap = Math.max(1, currentEnergyCap - 1);
  } else if (energyRemaining === 0) {
    nextEnergyCap = Math.max(1, currentEnergyCap - 1);
  }
  // Note: Eating + remaining >= 1 now only HOLDS your cap — true recovery requires REST/POWER NAP!

  const nextEnergyDebtStreak = applyUnhandledPenalties
    ? neglectedNight
      ? priorEnergyDebtStreak + 1
      : restoredTomorrow
      ? Math.max(0, priorEnergyDebtStreak - 1)
      : ateToday
      ? Math.max(0, priorEnergyDebtStreak - 1)
      : priorEnergyDebtStreak
    : priorEnergyDebtStreak;

  return {
    spentMoney,
    earnedMoney,
    readinessDelta,
    nextReadiness: clampReadiness(currentReadiness + readinessDelta),
    nextRaviTrust: clampTrust(currentRaviTrust + raviDelta),
    nextMeeraTrust: clampTrust(currentMeeraTrust + meeraDelta),
    energyUsed: clampedUsed,
    energyRemaining,
    nextEnergyCap,
    exhaustedWarning,
    hungryTomorrow,
    printedAfter,
    ateToday,
    nextEnergyDebtStreak,
    nextStudyPostponeCount: priorStudyPostpones + studyDeferredToday,
    phoneRestored,
  };
}

export function buildDayRecord(params: {
  day: number;
  startBudget: number;
  tasks: TaskPiece[];
  placedTaskIds: Set<string>;
  deferredTaskIds: Set<string>;
  refusedTaskIds: Set<string>;
  energyMax: number;
  readinessBefore: number;
  raviTrustBefore: number;
  meeraTrustBefore: number;
  difficulty?: DifficultyMode;
  hungry?: boolean;
  printed?: boolean;
  priorStudyPostpones?: number;
  priorEnergyDebtStreak?: number;
  decision?: DayDecisionRecord;
}): {
  record: DayRecord;
  nextEnergyCap: number;
  exhaustedWarning: boolean;
  readinessDelta: number;
  hungryTomorrow: boolean;
  printedAfter: boolean;
  nextEnergyDebtStreak: number;
  nextStudyPostponeCount: number;
  phoneRestored: boolean;
} {
  const {
    day,
    startBudget,
    tasks,
    placedTaskIds,
    deferredTaskIds,
    refusedTaskIds,
    energyMax,
    readinessBefore,
    raviTrustBefore,
    meeraTrustBefore,
    difficulty = 'hard',
    hungry = false,
    printed = false,
    priorStudyPostpones = 0,
    priorEnergyDebtStreak = 0,
    decision,
  } = params;

  const completedTasks: RecordedTask[] = [];
  const deferredTasks: RecordedTask[] = [];
  const refusedTasks: RecordedTask[] = [];
  const unhandledTasks: RecordedTask[] = [];

  for (const t of tasks) {
    const rec = toRecordedTask(t, day);
    if (placedTaskIds.has(t.id)) completedTasks.push(rec);
    else if (deferredTaskIds.has(t.id)) deferredTasks.push(rec);
    else if (refusedTaskIds.has(t.id)) refusedTasks.push(rec);
    else unhandledTasks.push(rec);
  }

  const forceTomorrowCapDelta = decision?.choiceId === 'd3_take_shift' ? -1 : 0;

  const fx = computeDailyEffects({
    tasks,
    placedTaskIds,
    deferredTaskIds,
    refusedTaskIds,
    currentReadiness: readinessBefore,
    currentRaviTrust: raviTrustBefore,
    currentMeeraTrust: meeraTrustBefore,
    currentEnergyCap: energyMax,
    difficulty,
    hungry,
    printed,
    forceTomorrowCapDelta,
    applyUnhandledPenalties: true,
    applyNightlyDecay: true,
    day,
    priorStudyPostpones,
    priorEnergyDebtStreak,
  });

  const endBudget = Math.max(0, startBudget + fx.earnedMoney - fx.spentMoney);

  return {
    record: {
      day,
      dayName: DAY_NAMES[(day - 1) % DAY_NAMES.length] ?? `Day ${day}`,
      startBudget,
      endBudget,
      spentMoney: fx.spentMoney,
      earnedMoney: fx.earnedMoney,
      energyRemaining: fx.energyRemaining,
      energyMax,
      energyUsed: fx.energyUsed,
      readinessAfter: fx.nextReadiness,
      raviTrustAfter: fx.nextRaviTrust,
      meeraTrustAfter: fx.nextMeeraTrust,
      decision,
      completedTasks,
      deferredTasks,
      refusedTasks,
      unhandledTasks,
    },
    nextEnergyCap: fx.nextEnergyCap,
    exhaustedWarning: fx.exhaustedWarning,
    readinessDelta: fx.readinessDelta,
    hungryTomorrow: fx.hungryTomorrow,
    printedAfter: fx.printedAfter,
    nextEnergyDebtStreak: fx.nextEnergyDebtStreak,
    nextStudyPostponeCount: fx.nextStudyPostponeCount,
    phoneRestored: fx.phoneRestored,
  };
}

function getStanding(trust: number): CharacterFinalOutcome['standing'] {
  if (trust >= 2) return 'Close';
  if (trust >= 1) return 'Warm';
  if (trust <= -1) return 'Strained';
  return 'Neutral';
}

export function evaluateEnding(
  records: DayRecord[],
  meta?: {
    phoneStatus?: PhoneStatus;
    storyFlags?: string[];
    dayChoices?: DayDecisionRecord[];
    finalReadiness?: number;
    finalRaviTrust?: number;
    finalMeeraTrust?: number;
    difficulty?: DifficultyMode;
    debtRemaining?: number;
    debtSource?: DebtSource;
    earlyFailure?: FailureEvidence;
  }
): EndingResult {
  const difficulty: DifficultyMode = meta?.difficulty ?? 'hard';
  const cfg = getDifficultyConfig(difficulty);
  const sorted = [...records].sort((a, b) => a.day - b.day);
  const startingBudget = INITIAL_BUDGET;
  const finalDayRecord = sorted[sorted.length - 1];
  const finalMoneyRemaining = finalDayRecord ? finalDayRecord.endBudget : INITIAL_BUDGET;
  let totalMoneySpent = sorted.reduce((sum, r) => sum + r.spentMoney, 0);
  let totalMoneyEarned = sorted.reduce((sum, r) => sum + (r.earnedMoney ?? 0), 0);

  for (const r of sorted) {
    const decision = r.decision ?? meta?.dayChoices?.find((c) => c.day === r.day);
    if (!decision) continue;
    const choiceDelta =
      typeof decision.moneyDelta === 'number'
        ? decision.moneyDelta
        : getStoryEventForDay(r.day, difficulty).choices.find((c) => c.id === decision.choiceId)
            ?.moneyDelta ?? 0;
    if (choiceDelta > 0) totalMoneyEarned += choiceDelta;
    else if (choiceDelta < 0) totalMoneySpent += Math.abs(choiceDelta);
  }

  const examReadiness =
    typeof meta?.finalReadiness === 'number'
      ? clampReadiness(meta.finalReadiness)
      : finalDayRecord?.readinessAfter ?? cfg.startReadiness;
  const raviTrust =
    typeof meta?.finalRaviTrust === 'number'
      ? meta.finalRaviTrust
      : finalDayRecord?.raviTrustAfter ?? 0;
  const meeraTrust =
    typeof meta?.finalMeeraTrust === 'number'
      ? meta.finalMeeraTrust
      : finalDayRecord?.meeraTrustAfter ?? 0;
  const phoneStatus: PhoneStatus = meta?.phoneStatus ?? 'working';
  const flags = meta?.storyFlags ?? [];
  const debtRemaining = meta?.debtRemaining ?? 0;
  const debtSource: DebtSource = meta?.debtSource ?? 'none';

  const tasksCompleted = sorted.reduce((sum, r) => sum + r.completedTasks.length, 0);
  const tasksRefused = sorted.reduce((sum, r) => sum + r.refusedTasks.length, 0);
  const tasksPostponed = sorted.reduce((sum, r) => sum + r.deferredTasks.length, 0);
  const tasksUnhandled = sorted.reduce((sum, r) => sum + r.unhandledTasks.length, 0);

  let postponedTasksReturned = 0;
  let totalEnergyUsed = 0;
  let lowEnergyDays = 0;
  let sumEnergyRemaining = 0;
  let mealsSkipped = 0;

  const energyHistory = sorted.map((r) => {
    totalEnergyUsed += r.energyUsed;
    sumEnergyRemaining += r.energyRemaining;
    if (cfg.maxEnergy >= 4 ? r.energyRemaining <= 1 : r.energyRemaining === 0) {
      lowEnergyDays += 1;
    }

    const allDayTasks = [
      ...r.completedTasks,
      ...r.deferredTasks,
      ...r.refusedTasks,
      ...r.unhandledTasks,
    ];
    postponedTasksReturned += allDayTasks.filter((t) => t.returnedFromKal).length;

    const hadFood = allDayTasks.some((t) => t.category === 'food');
    const ateFood = r.completedTasks.some((t) => t.category === 'food');
    if (hadFood && !ateFood) mealsSkipped += 1;

    return {
      day: r.day,
      dayName: r.dayName,
      energyRemaining: r.energyRemaining,
      energyMax: r.energyMax ?? cfg.maxEnergy,
      energyUsed: r.energyUsed,
    };
  });

  const averageEnergyRemaining =
    sorted.length > 0 ? Number((sumEnergyRemaining / sorted.length).toFixed(1)) : cfg.maxEnergy;

  // Build exact red-thread consequence links
  const consequenceLinks: ConsequenceLink[] = [];
  for (const r of sorted) {
    const nextRecord = sorted.find((nr) => nr.day === r.day + 1);
    for (const dt of r.deferredTasks) {
      let returnedCells = Math.min(4, dt.cellCount + 1);
      let outcome: ConsequenceOutcome = 'unhandled';

      if (nextRecord) {
        const matchCompleted = nextRecord.completedTasks.find((x) => x.id === dt.id);
        const matchDeferred = nextRecord.deferredTasks.find((x) => x.id === dt.id);
        const matchRefused = nextRecord.refusedTasks.find((x) => x.id === dt.id);
        const matchUnhandled = nextRecord.unhandledTasks.find((x) => x.id === dt.id);
        const match = matchCompleted || matchDeferred || matchRefused || matchUnhandled;
        if (match) returnedCells = match.cellCount;

        if (matchCompleted) outcome = 'completed';
        else if (matchDeferred) outcome = 'postponed';
        else if (matchRefused) outcome = 'refused';
        else outcome = 'unhandled';
      }

      consequenceLinks.push({
        id: `${r.day}-${dt.id}`,
        taskTitle: dt.title,
        category: dt.category,
        fromDay: r.day,
        toDay: Math.min(7, r.day + 1),
        originalCells: dt.cellCount,
        returnedCells,
        outcome,
      });
    }
  }

  let examFeeStatus: FinalWeekStats['examFeeStatus'] = 'not_encountered';
  let examFeeAmount = cfg.feeStandard;
  let examFeePaidLate = false;
  let examPrepared = false;

  for (const r of sorted) {
    for (const t of r.completedTasks) {
      if (t.category === 'study') examPrepared = true;
      if (t.category === 'exam_fee') {
        examFeeStatus = 'paid';
        examFeeAmount = t.costValue;
        examFeePaidLate = r.day >= 7;
      }
    }
    for (const t of r.refusedTasks) {
      if (t.category === 'exam_fee' && examFeeStatus !== 'paid') {
        examFeeStatus = 'refused';
        examFeeAmount = t.costValue;
      }
    }
    for (const t of r.unhandledTasks) {
      if (t.category === 'exam_fee' && examFeeStatus === 'not_encountered') {
        examFeeStatus = 'unpaid';
        examFeeAmount = t.costValue;
      }
    }
    for (const t of r.deferredTasks) {
      if (t.category === 'exam_fee' && examFeeStatus === 'not_encountered') {
        examFeeStatus = 'unpaid';
        examFeeAmount = t.costValue;
      }
    }
  }

  let rentStatus: FinalWeekStats['rentStatus'] = 'not_encountered';
  for (const r of sorted) {
    for (const t of r.completedTasks) {
      if (t.category === 'rent') rentStatus = 'paid';
    }
    for (const t of r.refusedTasks) {
      if (t.category === 'rent' && rentStatus !== 'paid') rentStatus = 'refused';
    }
    for (const t of r.unhandledTasks) {
      if (t.category === 'rent' && rentStatus === 'not_encountered') rentStatus = 'unpaid';
    }
    for (const t of r.deferredTasks) {
      if (t.category === 'rent' && rentStatus === 'not_encountered') rentStatus = 'unpaid';
    }
  }

  const raviStanding = getStanding(raviTrust);
  const meeraStanding = getStanding(meeraTrust);

  const characters: CharacterFinalOutcome[] = [
    {
      id: 'ravi',
      name: CHARACTER_META.ravi.name,
      role: CHARACTER_META.ravi.role,
      trust: raviTrust,
      standing: raviStanding,
      closingLine:
        raviStanding === 'Close'
          ? '“Keep that chai cup ready for next semester. You showed up when it counted.”'
          : raviStanding === 'Warm'
          ? '“Rough week, yaar. Glad we stayed on the same side.”'
          : raviStanding === 'Strained'
          ? '“Congrats on surviving Sunday. Maybe we’ll talk once the dust settles.”'
          : '“See you in the corridor next week. Get some real sleep.”',
    },
    {
      id: 'meera',
      name: CHARACTER_META.meera.name,
      role: CHARACTER_META.meera.role,
      trust: meeraTrust,
      standing: meeraStanding,
      closingLine:
        meeraStanding === 'Close'
          ? '“You’re one of the few people I trust before an exam. We cleared it together.”'
          : meeraStanding === 'Warm'
          ? '“Your notes held sharp. Proud of how you handled Friday.”'
          : meeraStanding === 'Strained'
          ? '“Next time, don’t vanish when the syllabus shifts. Glad it’s over.”'
          : '“Papers are handed in. Rest up before results drop.”',
    },
  ];

  const decisionEchoes: string[] = [];
  if (flags.includes('phone_fixed')) {
    decisionEchoes.push('Repairing the cracked screen kept syllabus updates & early-bird clues alive.');
  } else if (flags.includes('phone_broken')) {
    decisionEchoes.push('Leaving your phone broken forfeited the early fee discount and added manual runs.');
  }
  if (flags.includes('worked_shift_d3')) {
    decisionEchoes.push(`Wednesday’s canteen shift added ₹${cfg.shiftPay}, weighing down Thursday’s stamina.`);
  }
  if (flags.includes('answered_maa_d3')) {
    decisionEchoes.push('You answered Maa during the blackout — she quietly sent ₹50 UPI for dinner.');
  } else if (flags.includes('muted_maa_d3')) {
    decisionEchoes.push('You muted Maa’s call during the blackout to keep revising.');
  }
  if (flags.includes('ravi_birthday_kept')) {
    decisionEchoes.push('Joining Ravi’s birthday unlocked solved past papers and ₹40 payback Friday.');
  } else if (flags.includes('ravi_birthday_skipped')) {
    decisionEchoes.push(`Skipping Ravi’s birthday protected ₹${cfg.bdayCost}, leaving Friday quiet.`);
  }
  if (flags.includes('helped_meera_d5') && phoneStatus !== 'broken') {
    decisionEchoes.push(`Helping Meera unlocked the ₹${cfg.feeEarlyBird} early-bird exam fee.`);
  }
  if (debtRemaining > 0) {
    decisionEchoes.push(
      `Ended the week still owing ₹${debtRemaining} (${debtSource === 'ravi' ? 'to Ravi' : 'to the hostel shop'}).`
    );
  }
  if (rentStatus !== 'paid' && rentStatus !== 'not_encountered') {
    decisionEchoes.push('Hostel rent remained unpaid when the warden closed Sunday’s ledger.');
  }

  // Personal reconstructed key moments for EndingScreen
  const keyMoments: { day: number; label: string; detail: string }[] = [];
  for (const r of sorted) {
    if (r.decision) {
      keyMoments.push({
        day: r.day,
        label: r.decision.eventTitle,
        detail: r.decision.choiceLabel,
      });
    }
  }

  const unlockedOpportunities: string[] = [];
  if (examReadiness >= cfg.targetReadiness)
    unlockedOpportunities.push(`Exam passed (${examReadiness}%/${cfg.targetReadiness}%)`);
  if (examPrepared) unlockedOpportunities.push('Core notes studied');
  if (examFeeStatus === 'paid')
    unlockedOpportunities.push(examFeePaidLate ? 'Exam fee paid late' : 'Exam fee stamped on time');
  if (rentStatus === 'paid') unlockedOpportunities.push('Hostel rent cleared');
  if (raviTrust >= 2) unlockedOpportunities.push('Ravi’s trust earned');
  if (meeraTrust >= 2) unlockedOpportunities.push('Meera’s shortcut unlocked');
  if (flags.includes('hidden_note_found')) unlockedOpportunities.push('Found hidden ₹50 note');

  const examPassed = examFeeStatus === 'paid' && examReadiness >= cfg.targetReadiness;

  const stats: FinalWeekStats = {
    startingBudget,
    finalMoneyRemaining,
    totalMoneySpent,
    totalMoneyEarned,
    examReadiness,
    examTargetReadiness: cfg.targetReadiness,
    examPassed,
    phoneStatus,
    tasksCompleted,
    tasksRefused,
    tasksPostponed,
    tasksUnhandled,
    postponedTasksReturned,
    totalEnergyUsed,
    averageEnergyRemaining,
    lowEnergyDays,
    energyHistory,
    characters,
    examFeeStatus,
    examFeeAmount,
    examFeePaidLate,
    examPrepared,
    rentStatus,
    consequenceLinks,
    decisionEchoes,
    unlockedOpportunities,
    daysRecorded: sorted.length,
    difficulty,
    debtRemaining,
    debtSource,
    mealsSkipped,
    keyMoments,
  };

  const heavyDeferral =
    tasksPostponed >= 4 ||
    consequenceLinks.filter((c) => c.outcome === 'refused' || c.outcome === 'unhandled').length >= 2;
  const relationshipsStrained = raviTrust <= -1 || meeraTrust <= -1;
  const rentUnpaid = rentStatus === 'refused' || rentStatus === 'unpaid';
  const hasDebt = debtRemaining > 0;
  const energyStrained = lowEnergyDays >= 4 || mealsSkipped >= 2;
  const printedDone = sorted.some((r) => r.completedTasks.some((t) => t.category === 'printing'));

  // Early mid-week collapse takes absolute priority — zero fake rescues!
  if (meta?.earlyFailure) {
    return {
      id: 'complete_collapse',
      title: meta.earlyFailure.headline,
      subtitle: `Run collapsed on Day ${meta.earlyFailure.failedOnDay} (${cfg.label} mode).`,
      narrative: `${meta.earlyFailure.triggerDecision} ${meta.earlyFailure.whyUnrecoverable}`,
      accentColor: 'coral',
      stats,
      failureEvidence: meta.earlyFailure,
      isEarlyFailure: true,
    };
  }

  // Build real contributing evidence if the player failed Day 7
  const makeDay7Evidence = (
    reason: FailureEvidence['reason'],
    headline: string,
    triggerDecision: string,
    whyUnrecoverable: string,
    preventiveAlternative: string
  ): FailureEvidence => ({
    reason,
    failedOnDay: sorted.length || 7,
    headline,
    triggerDecision,
    contributingDecisions: buildContributingDecisions({
      records: sorted,
      dayChoices: meta?.dayChoices ?? sorted.map((r) => r.decision).filter(Boolean) as DayDecisionRecord[],
      storyFlags: flags,
      debt: debtRemaining,
      debtSource,
      phoneStatus,
      printed: printedDone,
    }),
    resourceSnapshot: {
      money: finalMoneyRemaining,
      debt: debtRemaining,
      readiness: examReadiness,
      targetReadiness: cfg.targetReadiness,
      energyCap: finalDayRecord?.energyMax ?? cfg.maxEnergy,
      raviTrust,
      meeraTrust,
      mealsSkipped,
    },
    whyUnrecoverable,
    preventiveAlternative,
  });

  // 1. Excellent Survival — genuinely mastered the week
  if (
    examPassed &&
    examReadiness >= cfg.targetReadiness + 8 &&
    !rentUnpaid &&
    !hasDebt &&
    raviTrust >= 1 &&
    meeraTrust >= 1 &&
    mealsSkipped === 0 &&
    lowEnergyDays < 4 &&
    !heavyDeferral &&
    !examFeePaidLate
  ) {
    return {
      id: 'excellent_survival',
      title: 'Excellent Survival',
      subtitle: `Mastered ${cfg.label} mode with real sacrifices and nothing broken.`,
      narrative: `You cleared Hall B at ${examReadiness}% (${cfg.targetReadiness}% needed), paid the ₹${examFeeAmount} fee on time and settled hostel rent, stayed debt-free, never skipped a meal, and kept both Ravi and Meera on your side with ₹${finalMoneyRemaining} left.`,
      accentColor: 'green',
      stats,
    };
  }

  // 2. Barely Successful Week (clean win, tighter margin)
  if (
    examPassed &&
    !rentUnpaid &&
    !hasDebt &&
    !relationshipsStrained &&
    !energyStrained &&
    !heavyDeferral
  ) {
    return {
      id: 'made_it_through',
      title: 'Barely Made It Through',
      subtitle: `Beat ${cfg.label} mode with the paper, rent, and friendships intact.`,
      narrative: `You walked into Hall B at ${examReadiness}% readiness (${cfg.targetReadiness}% needed), cleared your ₹${examFeeAmount} fee and hostel rent, owed nothing, and left with ₹${finalMoneyRemaining} in your pocket. Room 203 finally feels quiet tonight.`,
      accentColor: 'green',
      stats,
    };
  }

  // 3. Passed, But Relationships Damaged
  if (examPassed && relationshipsStrained && !rentUnpaid && !hasDebt && !energyStrained) {
    const who =
      raviTrust <= -1 && meeraTrust <= -1
        ? 'Ravi and Meera'
        : raviTrust <= -1
        ? 'Ravi'
        : 'Meera';
    return {
      id: 'academic_lonely',
      title: 'Passed, Alone',
      subtitle: 'The marksheet says pass. The corridor says otherwise.',
      narrative: `You cleared Hall B at ${examReadiness}%, paid your fee and rent, and owed zero rupees. Still, ${who} pulled away after the choices you made this week.`,
      accentColor: 'purple',
      stats,
      failureEvidence: makeDay7Evidence(
        'relationship_collapse',
        'Damaged Relationships',
        `Finished with Ravi trust ${raviTrust} and Meera trust ${meeraTrust}.`,
        'You prioritized cash and solo study over the people who carried notes, hints, and emergency trust.',
        'Invest in Day 1 notes, Day 4 birthday, or Day 5 derivation to keep Wing 204 warm.'
      ),
    };
  }

  // 4. Survival Through Debt / Exhaustion / Unpaid Rent
  if (examPassed && (relationshipsStrained || rentUnpaid || hasDebt || energyStrained)) {
    const costParts: string[] = [];
    if (rentUnpaid) costParts.push('unpaid hostel rent');
    if (hasDebt) costParts.push(`₹${debtRemaining} still owed`);
    if (relationshipsStrained) costParts.push('strained friendships');
    if (mealsSkipped >= 2) costParts.push(`${mealsSkipped} skipped meals`);
    else if (energyStrained) costParts.push(`${lowEnergyDays} exhausting nights`);
    return {
      id: 'survived_debt_exhaustion',
      title: 'Survived On Fumes & Debt',
      subtitle: 'You beat Sunday’s exam—and broke something to get there.',
      narrative: `Your exam fee is stamped and ${examReadiness}% readiness carried you through Hall B. Still, the week left real damage: ${costParts.join(', ')}.`,
      accentColor: 'marigold',
      stats,
      failureEvidence: makeDay7Evidence(
        hasDebt || rentUnpaid ? 'bankrupt_debt_spiral' : 'burnout_collapse',
        'Costly Survival',
        `Passed the exam while leaving ${costParts.join(' & ')}.`,
        'Passing Hall B does not erase unpaid rent, overdue debt, or physical burnout carrying into next week.',
        'Work Wednesday’s shift early, skip optional Auto/Laundry, and reserve a Rest block after exhausting days.'
      ),
    };
  }

  // 5. Complete Collapse (no fee paid AND failed prep / buried in debt)
  if (examFeeStatus !== 'paid' && (hasDebt || rentUnpaid || tasksPostponed >= 4)) {
    return {
      id: 'complete_collapse',
      title: 'Complete Collapse',
      subtitle: 'The week broke across money, deadlines, and preparation together.',
      narrative: `Sunday arrived at ${examReadiness}% of ${cfg.targetReadiness}% readiness with the exam fee ${examFeeStatus}${rentUnpaid ? ', hostel rent unpaid' : ''}${hasDebt ? `, and ₹${debtRemaining} owed` : ''}.`,
      accentColor: 'coral',
      stats,
      failureEvidence: makeDay7Evidence(
        'exam_fee_missed',
        'Complete Collapse',
        `Day 7 closed with Exam Fee ${examFeeStatus}, Rent ${rentStatus}, and ${examReadiness}%/${cfg.targetReadiness}% prep.`,
        'Missing the fee stamp, hostel rent, and readiness target simultaneously leaves no clean path forward.',
        'Prioritize Printing by Day 5, Exam Fee on Saturday, and core daily Study before optional errands.'
      ),
    };
  }

  // 6. Financial Survival, Academic Failure
  if ((examFeeStatus === 'paid' && !rentUnpaid && !hasDebt) && examReadiness < cfg.targetReadiness) {
    const gap = cfg.targetReadiness - examReadiness;
    return {
      id: 'financial_survival_academic_fail',
      title: 'Wallet Survived, Exam Didn’t',
      subtitle: 'You closed the ledger—and fell short in Hall B.',
      narrative: `Your fee and rent were paid with ₹${finalMoneyRemaining} remaining, zero debt, and steady nerves. Still, ${examReadiness}% readiness fell ${gap}% short of the ${cfg.targetReadiness}% needed to pass.`,
      accentColor: 'coral',
      stats,
      failureEvidence: makeDay7Evidence(
        'exam_failed',
        `Missed Exam Target By ${gap}%`,
        `Entered Hall B at ${examReadiness}% readiness (needed ${cfg.targetReadiness}%).`,
        `Protecting ₹${finalMoneyRemaining} came at the cost of missed or low-efficiency study blocks.`,
        'Complete Printing by Day 5 (unlocks 100% study), avoid Hungry Fog (0.7×), and finish Ravi’s past papers.'
      ),
    };
  }

  if (heavyDeferral || hasDebt || (examFeeStatus !== 'paid' && tasksPostponed >= 1)) {
    return {
      id: 'tomorrow_caught_up',
      title: 'Tomorrow Caught Up',
      subtitle: 'The red threads pulled tighter every morning.',
      narrative: `You pushed ${tasksPostponed} ${
        tasksPostponed === 1 ? 'task' : 'tasks'
      } forward across the week, and Sunday arrived at ${examReadiness}% readiness${
        examFeeStatus !== 'paid' && examFeeStatus !== 'not_encountered'
          ? ' with the exam fee unpaid'
          : ''
      }${hasDebt ? ` and ₹${debtRemaining} owed` : ''}. Tomorrow always collects interest.`,
      accentColor: 'coral',
      stats,
      failureEvidence: makeDay7Evidence(
        examFeeStatus !== 'paid' ? 'exam_fee_missed' : 'schedule_collapse',
        'Tomorrow Collected Interest',
        `Deferred ${tasksPostponed} tasks across the week (prep ended at ${examReadiness}%).`,
        'Postponed tasks returned heavier and displaced higher-value study and payment deadlines.',
        'Refuse optional tasks instead of pushing them onto tomorrow’s page.'
      ),
    };
  }

  return {
    id: 'different_kind_of_win',
    title: 'Fell Short Of Sunday',
    subtitle: 'Not every ledger line closed before the Hall B bell.',
    narrative: `The week ended at ${examReadiness}% of ${cfg.targetReadiness}% readiness with ₹${finalMoneyRemaining} left${
      raviTrust >= 1 || meeraTrust >= 1 ? ' and friendships still alive' : ''
    }. Check the ledger below to see exactly where the margin slipped.`,
    accentColor: 'purple',
    stats,
    failureEvidence: makeDay7Evidence(
      'exam_failed',
      `Short Of Pass Mark (${examReadiness}%/${cfg.targetReadiness}%)`,
      `Entered Sunday ${Math.max(0, cfg.targetReadiness - examReadiness)}% below target readiness.`,
      'Unfinished study blocks, nightly decay, or fee shortfalls kept the run from crossing the finish line.',
      'Finish Printing early, eat daily to avoid 0.7× study fog, and lock in core study blocks.'
    ),
  };
}
