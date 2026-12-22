import {
  DayDecisionRecord,
  DayRecord,
  DebtSource,
  DifficultyMode,
  FailureEvidence,
  FailureReason,
  PhoneStatus,
  TaskPiece,
} from '../types/game';
import { getDifficultyConfig } from '../data/difficultyData';
import { inferTaskCategory } from '../data/prototypeData';

export function buildContributingDecisions(params: {
  records: DayRecord[];
  dayChoices: DayDecisionRecord[];
  storyFlags: string[];
  debt: number;
  debtSource: DebtSource;
  phoneStatus: PhoneStatus;
  printed: boolean;
}): string[] {
  const { records, dayChoices, storyFlags, debt, debtSource, phoneStatus, printed } = params;
  const notes: string[] = [];

  for (const ch of dayChoices) {
    if (ch.choiceId === 'd2_skip_phone') {
      notes.push('Day 2: Left phone broken → lost Maa’s ₹50 call & early-bird exam fee discount.');
    } else if (ch.choiceId === 'd2_temp_phone' && phoneStatus !== 'repaired') {
      notes.push('Day 2: Used ₹30 temporary tape → phone failed again on Day 5.');
    } else if (ch.choiceId === 'd3_take_shift') {
      notes.push('Day 3: Worked canteen shift → drained Thursday stamina & lost -4% prep.');
    } else if (ch.choiceId === 'd4_birthday_skip') {
      notes.push('Day 4: Skipped Ravi’s birthday → forfeited Friday’s past papers (+₹40, +9% prep).');
    } else if (ch.choiceId === 'd5_decline_meera') {
      notes.push('Day 5: Declined Meera → forfeited Saturday’s early-bird exam fee discount.');
    }
  }

  const skippedMeals = records.filter((r) => {
    const all = [...r.completedTasks, ...r.deferredTasks, ...r.refusedTasks, ...r.unhandledTasks];
    return all.some((t) => t.category === 'food') && !r.completedTasks.some((t) => t.category === 'food');
  });
  if (skippedMeals.length > 0) {
    notes.push(
      `Skipped food on Day ${skippedMeals.map((r) => r.day).join(', ')} → triggered Hungry Fog (0.7× study & energy cap loss).`
    );
  }

  const deferredStudyDays = records.filter((r) =>
    r.deferredTasks.some((t) => t.category === 'study')
  );
  if (deferredStudyDays.length > 0) {
    notes.push(
      `Postponed studying on Day ${deferredStudyDays.map((r) => r.day).join(', ')} → tasks grew bigger & readiness decayed.`
    );
  }

  if (!printed && records.some((r) => r.day >= 3)) {
    notes.push('Never finished Printing → study blocks ran permanently at 0.8× efficiency.');
  }

  if (debt > 0) {
    notes.push(
      `Active unpaid debt of ₹${debt} (${debtSource === 'ravi' ? 'to Ravi' : 'to the hostel shop'}).`
    );
  }

  if (storyFlags.includes('d6_wait_afternoon')) {
    notes.push('Waited for Saturday’s afternoon queue → doubled fee block footprint.');
  }

  return notes.slice(0, 5);
}

export function evaluateEarlyFailure(params: {
  day: number;
  difficulty: DifficultyMode;
  records: DayRecord[];
  latestRecord: DayRecord;
  dayTasks: TaskPiece[];
  placedTaskIds: Set<string>;
  refusedTaskIds: Set<string>;
  deferredTaskIds: Set<string>;
  dayChoices: DayDecisionRecord[];
  storyFlags: string[];
  debt: number;
  debtSource: DebtSource;
  phoneStatus: PhoneStatus;
  printed: boolean;
  nextEnergyCap: number;
  energyDebtStreak: number;
  studyPostponeCount: number;
  totalMealsSkipped: number;
}): FailureEvidence | null {
  const {
    day,
    difficulty,
    records,
    latestRecord,
    dayTasks,
    placedTaskIds,
    refusedTaskIds,
    deferredTaskIds,
    dayChoices,
    storyFlags,
    debt,
    debtSource,
    phoneStatus,
    printed,
    nextEnergyCap,
    energyDebtStreak,
    studyPostponeCount,
    totalMealsSkipped,
  } = params;

  const cfg = getDifficultyConfig(difficulty);
  const allRecords = [...records.filter((r) => r.day !== latestRecord.day), latestRecord].sort(
    (a, b) => a.day - b.day
  );
  const totalDeferred = allRecords.reduce((sum, r) => sum + r.deferredTasks.length, 0);

  const snapshot = {
    money: latestRecord.endBudget,
    debt,
    readiness: latestRecord.readinessAfter,
    targetReadiness: cfg.targetReadiness,
    energyCap: nextEnergyCap,
    raviTrust: latestRecord.raviTrustAfter,
    meeraTrust: latestRecord.meeraTrustAfter,
    mealsSkipped: totalMealsSkipped,
  };

  const makeFailure = (
    reason: FailureReason,
    headline: string,
    triggerDecision: string,
    whyUnrecoverable: string,
    preventiveAlternative: string
  ): FailureEvidence => ({
    reason,
    failedOnDay: day,
    headline,
    triggerDecision,
    contributingDecisions: buildContributingDecisions({
      records: allRecords,
      dayChoices,
      storyFlags,
      debt,
      debtSource,
      phoneStatus,
      printed,
    }),
    resourceSnapshot: snapshot,
    whyUnrecoverable,
    preventiveAlternative,
  });

  // 1. Exam fee refused on Day 6 or Day 7 — immediate shutter closure
  const feeTask = dayTasks.find((t) => inferTaskCategory(t) === 'exam_fee');
  if (feeTask && refusedTaskIds.has(feeTask.id)) {
    return makeFailure(
      'exam_fee_missed',
      'Exam Fee Shutter Closed',
      `Day ${day}: Refused ${feeTask.title} (₹${feeTask.costValue}).`,
      'Without a stamped exam fee receipt, Hall B bars your entry regardless of study readiness.',
      `Reserve ₹${cfg.feeEarlyBird}–₹${cfg.feeStandard} before Saturday, work Wednesday’s shift, or unlock Meera’s early-bird slot.`
    );
  }

  // 2. Day 6 night check: deferred fee -> Sunday late fee mathematically unpayable even with max borrowing
  if (day === 6 && feeTask && deferredTaskIds.has(feeTask.id)) {
    const maxReachable = latestRecord.endBudget + (debt === 0 ? cfg.borrowLimit : 0);
    if (maxReachable < cfg.feeLate) {
      return makeFailure(
        'exam_fee_missed',
        'Priced Out Of Sunday’s Late Fee',
        `Day 6: Pushed EXAM FEE past the 4 PM counter (late fee spikes to ₹${cfg.feeLate}).`,
        `You carry ₹${latestRecord.endBudget}${debt > 0 ? ' with borrowing already maxed' : ` (max ₹${maxReachable} even after borrowing ₹${cfg.borrowLimit})`} — ₹${cfg.feeLate - maxReachable} short of Sunday’s late fee.`,
        `Pay the fee on Saturday (₹${cfg.feeEarlyBird} early-bird or ₹${cfg.feeStandard} standard) and skip optional Auto/Laundry earlier in the week.`
      );
    }
  }

  // 3. Burnout Collapse — consecutive neglected nights without food or rest
  if (day < 7 && energyDebtStreak >= cfg.burnoutStreakLimit) {
    return makeFailure(
      'burnout_collapse',
      'Collapsed From Exhaustion',
      `Day ${day}: Pushed through ${energyDebtStreak} consecutive nights with 0 energy or skipped meals.`,
      `Your stamina cap dropped to ${nextEnergyCap}/${cfg.maxEnergy} after ${totalMealsSkipped} skipped meal${totalMealsSkipped === 1 ? '' : 's'} — too drained to execute upcoming study & fee tasks safely.`,
      'Protect daily Food first, schedule Power Nap / Chai & Rest after heavy shifts, and stop stacking 0-energy nights.'
    );
  }

  // 4. Insolvency & Debt Spiral (before Day 7)
  if (
    day >= 4 &&
    day < 7 &&
    debt > 0 &&
    latestRecord.endBudget < cfg.foodCost &&
    totalMealsSkipped >= 2
  ) {
    return makeFailure(
      'bankrupt_debt_spiral',
      'Trapped In A Debt Spiral',
      `Day ${day}: Finished with ₹${latestRecord.endBudget}, ₹${debt} owed, and ${totalMealsSkipped} skipped meals.`,
      `Borrowing is already maxed out, cash cannot buy tomorrow’s ₹${cfg.foodCost} meal, and mandatory fee/rent deadlines still sit ahead.`,
      'Avoid borrowing before Wednesday’s shift; cut optional expenses (Auto, Laundry) early so debt stays zero.'
    );
  }

  // 5. Postponement Overflow — buried by compounding red-thread tasks
  const pushedCountToday = latestRecord.deferredTasks.length;
  if (
    day >= 3 &&
    day < 7 &&
    totalDeferred >= cfg.postponeCollapseLimit &&
    (pushedCountToday >= 2 || studyPostponeCount >= 3)
  ) {
    return makeFailure(
      'schedule_collapse',
      'Buried By Tomorrow',
      `Day ${day}: Pushed ${pushedCountToday} more task${pushedCountToday === 1 ? '' : 's'} onto Kal (${totalDeferred} total deferred this week).`,
      'Postponed tasks grew into awkward 4-cell blocks that physically choke your remaining 4×4 schedule alongside mandatory classes.',
      'Refuse low-priority optional tasks instead of deferring them; only push to Kal when tomorrow actually has open space.'
    );
  }

  // 6. Total Social Collapse — both Ravi and Meera completely shut out
  if (
    day >= 5 &&
    day < 7 &&
    latestRecord.raviTrustAfter <= -3 &&
    latestRecord.meeraTrustAfter <= -3
  ) {
    return makeFailure(
      'relationship_collapse',
      'Shut Out Of Wing 204',
      `Day ${day}: Both Ravi (${latestRecord.raviTrustAfter}) and Meera (${latestRecord.meeraTrustAfter}) lost all trust.`,
      'With every door shut, you lost past papers, early-bird fee access, corridor tips, and emergency borrowing support.',
      'Show up for at least one friend when it counts — Day 1 notes, Day 4 birthday, or Day 5 derivation.'
    );
  }

  // Unused placedTaskIds suppressed cleanly; referenced for future rule hooks
  void placedTaskIds;
  return null;
}
