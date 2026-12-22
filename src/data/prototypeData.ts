import { DifficultyMode, FixedBlock, PhoneStatus, TaskCategory, TaskPiece } from '../types/game';
import { getDifficultyConfig, isDayRainy } from './difficultyData';

export const GRID_SIZE = 4;

export const FIXED_CLASS_BLOCK: FixedBlock = {
  id: 'morning-class',
  title: 'CLASS',
  subtitle: 'Mandatory · 4 hrs',
  row: 0,
  col: 0,
  rowSpan: 2,
  colSpan: 2,
};

/**
 * Primary fixed block shown on each day's page.
 * Together with getExtraBlockedCellsForDay(day, difficulty), every day feels
 * spatially distinct and tighter on Hard/Nightmare.
 */
export function getFixedBlockForDay(day: number): FixedBlock {
  if (day === 2) {
    return {
      id: 'morning-class-d2',
      title: 'CLASS',
      subtitle: 'Lectures · 4 hrs',
      row: 0,
      col: 1,
      rowSpan: 2,
      colSpan: 2,
    };
  }
  if (day === 3) {
    return {
      id: 'lab-block',
      title: 'LAB',
      subtitle: 'Practical · 4 hrs',
      row: 0,
      col: 0,
      rowSpan: 2,
      colSpan: 2,
    };
  }
  if (day === 4) {
    return {
      id: 'seminar-block',
      title: 'SEMINAR',
      subtitle: 'Attendance · 4 hrs',
      row: 1,
      col: 0,
      rowSpan: 2,
      colSpan: 2,
    };
  }
  if (day === 5) {
    return {
      id: 'review-class',
      title: 'MOCK',
      subtitle: 'Hall quiz · 4 hrs',
      row: 0,
      col: 2,
      rowSpan: 2,
      colSpan: 2,
    };
  }
  if (day === 6) {
    return {
      id: 'revision-morning',
      title: 'TUTORIAL',
      subtitle: 'Doubts · 4 hrs',
      row: 0,
      col: 0,
      rowSpan: 2,
      colSpan: 2,
    };
  }
  if (day === 7) {
    return {
      id: 'exam-hall',
      title: 'EXAM',
      subtitle: 'Hall B · 4 hrs',
      row: 0,
      col: 1,
      rowSpan: 2,
      colSpan: 2,
    };
  }
  return FIXED_CLASS_BLOCK;
}

export interface ExtraBlockedCell {
  row: number;
  col: number;
  label: string;
}

/** Split secondary fixed obstacles (sleep/meals/blackout/queue/commute) per day & difficulty */
export function getExtraBlockedCellsForDay(
  day: number,
  difficulty: DifficultyMode = 'hard',
  options?: { hasDebtShop?: boolean; hasPowerCut?: boolean; phoneBroken?: boolean }
): ExtraBlockedCell[] {
  const cells: ExtraBlockedCell[] = [];

  // Mandatory rest/commute blocks that tighten the 4x4 grid into real packing puzzles
  if (day === 1) {
    cells.push({ row: 3, col: 0, label: 'UNPACK' });
    cells.push({ row: 3, col: 3, label: 'DINNER' });
    if (difficulty !== 'normal') cells.push({ row: 2, col: 3, label: 'HOSTEL' });
    if (difficulty === 'nightmare') cells.push({ row: 0, col: 3, label: 'ROLL' });
  } else if (day === 2) {
    cells.push({ row: 3, col: 0, label: 'SLEEP' });
    cells.push({ row: 3, col: 3, label: 'MESS' });
    if (difficulty !== 'normal') cells.push({ row: 0, col: 3, label: 'COMMUTE' });
    if (difficulty === 'nightmare') cells.push({ row: 2, col: 3, label: 'CALL' });
  } else if (day === 3) {
    cells.push({ row: 3, col: 0, label: 'RAIN' });
    cells.push({ row: 3, col: 3, label: 'SHIFT' });
    cells.push({ row: 0, col: 3, label: 'BUS' });
    if (difficulty !== 'normal') cells.push({ row: 1, col: 3, label: 'SLEEP' });
    if (difficulty === 'nightmare') cells.push({ row: 2, col: 3, label: 'TEA' });
  } else if (day === 4) {
    cells.push({ row: 0, col: 3, label: 'SLEEP' });
    cells.push({ row: 3, col: 3, label: 'TERRACE' });
    if (difficulty !== 'normal') cells.push({ row: 3, col: 0, label: 'MESS' });
    if (difficulty === 'nightmare') cells.push({ row: 2, col: 3, label: 'CALL' });
  } else if (day === 5) {
    cells.push({ row: 3, col: 0, label: 'SLEEP' });
    cells.push({ row: 2, col: 0, label: 'MESS' });
    cells.push({ row: 3, col: 3, label: 'NOISE' });
    if (difficulty !== 'normal') cells.push({ row: 0, col: 0, label: 'ROLL' });
    if (difficulty === 'nightmare') cells.push({ row: 1, col: 0, label: 'QUEUE' });
  } else if (day === 6) {
    cells.push({ row: 3, col: 0, label: 'QUEUE' });
    cells.push({ row: 3, col: 3, label: 'RAIN' });
    cells.push({ row: 0, col: 3, label: 'SLEEP' });
    if (difficulty !== 'normal') cells.push({ row: 1, col: 3, label: 'MESS' });
    if (difficulty === 'nightmare') cells.push({ row: 2, col: 3, label: 'FORMS' });
  } else if (day === 7) {
    cells.push({ row: 3, col: 0, label: 'PACK' });
    cells.push({ row: 3, col: 3, label: 'BELL' });
    if (difficulty !== 'normal') cells.push({ row: 0, col: 3, label: 'SLEEP' });
    if (difficulty === 'nightmare') cells.push({ row: 2, col: 3, label: 'CHECK' });
  }

  // Dynamic real-world interruption blocks (shop ledger visit or broken-phone confusion)
  if (day === 6 && options?.hasDebtShop && !cells.some((c) => c.row === 2 && c.col === 0)) {
    cells.push({ row: 2, col: 0, label: 'LEDGER' });
  }
  if (
    options?.hasPowerCut &&
    day === 3 &&
    !cells.some((c) => c.row === 2 && c.col === 2)
  ) {
    cells.push({ row: 2, col: 2, label: 'OUTAGE' });
  }
  if (
    options?.phoneBroken &&
    day === 5 &&
    !cells.some((c) => c.row === 2 && c.col === 1)
  ) {
    cells.push({ row: 2, col: 1, label: 'SEARCH' });
  }

  // Deduplicate and avoid overlapping main fixed block
  const main = getFixedBlockForDay(day);
  const seen = new Set<string>();
  return cells.filter((cell) => {
    const key = `${cell.row},${cell.col}`;
    if (seen.has(key)) return false;
    const inMain =
      cell.row >= main.row &&
      cell.row < main.row + main.rowSpan &&
      cell.col >= main.col &&
      cell.col < main.col + main.colSpan;
    if (inMain) return false;
    seen.add(key);
    return true;
  });
}

export const DAY_NAMES = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

function makeFoodTask(day: number, difficulty: DifficultyMode): TaskPiece {
  const cfg = getDifficultyConfig(difficulty);
  return {
    id: `d${day}-food`,
    title: 'FOOD',
    costLabel: `₹${cfg.foodCost}`,
    costValue: cfg.foodCost,
    cellCount: 1,
    cellsLabel: 'One cell',
    colorKey: 'coral',
    shape: [{ row: 0, col: 0 }],
    note: day === 7 ? 'Simple breakfast before Hall B.' : 'Mess meal & evening chai.',
    whyMatters: 'Skipping food triggers Hungry Fog tomorrow (0.7× study & -1 energy cap).',
    onCompleteText: 'Fed & steady for tomorrow.',
    onDeferText: 'Starves tomorrow (-1 cap & 0.7× study).',
    onRefuseText: 'Hungry tomorrow (-1 cap & 0.7× study).',
    energyCost: 0,
    category: 'food',
    originDay: day,
    effects: { energyTomorrowDelta: 0 },
  };
}

export function buildInitialDayTasks(difficulty: DifficultyMode = 'hard'): TaskPiece[] {
  const cfg = getDifficultyConfig(difficulty);
  return [
    makeFoodTask(1, difficulty),
    {
      id: 'd1-travel',
      title: 'AUTO',
      costLabel: `₹${cfg.autoCost}`,
      costValue: cfg.autoCost,
      cellCount: 2,
      cellsLabel: 'Two cells',
      colorKey: 'marigold',
      shape: [
        { row: 0, col: 0 },
        { row: 0, col: 1 },
      ],
      note: 'Shared auto to north campus.',
      whyMatters: 'Optional shortcut to get early lab notes signed.',
      onCompleteText: 'Readiness +3.',
      onDeferText: 'Grows +1 cell tomorrow.',
      onRefuseText: 'Saves cash for later.',
      energyCost: 1,
      category: 'travel',
      originDay: 1,
      isOptional: true,
      effects: { readiness: 3 },
      deferReadinessPenalty: -1,
    },
    {
      id: 'd1-study',
      title: 'STUDY',
      costLabel: 'Free',
      costValue: 0,
      cellCount: 3,
      cellsLabel: 'Three cells',
      colorKey: 'purple',
      shape: [
        { row: 0, col: 0 },
        { row: 1, col: 0 },
        { row: 1, col: 1 },
      ],
      note: 'Core syllabus chapter (press R to rotate).',
      whyMatters: 'Biggest early readiness jump while your mind is fresh.',
      onCompleteText: `Prep +${cfg.studyBaseGain} (scaled by energy).`,
      onDeferText: 'Grows to 4 cells · Prep -3.',
      onRefuseText: 'Falls behind (-5 Prep).',
      energyCost: 2,
      category: 'study',
      originDay: 1,
      effects: { readiness: cfg.studyBaseGain },
      deferReadinessPenalty: -3,
      refuseReadinessPenalty: -5,
    },
  ];
}

export const SAMPLE_TASKS: TaskPiece[] = buildInitialDayTasks('hard');

export function inferTaskCategory(task: Pick<TaskPiece, 'title' | 'category'>): TaskCategory {
  if (task.category) return task.category;
  const upper = task.title.toUpperCase();
  if (upper.includes('EXAM FEE')) return 'exam_fee';
  if (upper.includes('EXAM')) return 'exam';
  if (upper.includes('RENT')) return 'rent';
  if (upper.includes('NAP') || upper.includes('REST')) return 'rest';
  if (upper.includes('SHIFT') || upper.includes('WORK')) return 'work';
  if (
    upper.includes('CALL') ||
    upper.includes('CHAI') ||
    upper.includes('RAVI') ||
    upper.includes('MEERA')
  ) {
    return 'friendship';
  }
  if (
    upper.includes('STUDY') ||
    upper.includes('PAPERS') ||
    upper.includes('NOTES') ||
    upper.includes('MOCK') ||
    upper.includes('REVISION')
  ) {
    return 'study';
  }
  if (upper.includes('TRAVEL') || upper.includes('AUTO')) return 'travel';
  if (upper.includes('LAUNDRY')) return 'laundry';
  if (upper.includes('PRINT') || upper.includes('NOTICE')) return 'printing';
  return 'food';
}

const CELL_WORD = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five'];

export function formatCellsLabel(count: number): string {
  const word = CELL_WORD[count] ?? String(count);
  return `${word} ${count === 1 ? 'cell' : 'cells'}`;
}

export function growTaskForTomorrow(task: TaskPiece, fromDay?: number): TaskPiece {
  const category = inferTaskCategory(task);
  if (task.shape.length >= 4) {
    return {
      ...task,
      category,
      returnedFromKal: true,
      grownFromCells: task.cellCount,
      originDay: task.originDay ?? fromDay,
      isUrgent: true,
      note: 'Maximum weight from Kal — place or refuse.',
      onDeferText: 'Already at maximum 4-cell weight.',
    };
  }

  const occupied = new Set(task.shape.map((s) => `${s.row},${s.col}`));
  // Favor awkward L/T tetromino shapes when postponing so tomorrow's grid genuinely tightens
  const candidates = [
    { row: 1, col: 0 },
    { row: 0, col: 2 },
    { row: 1, col: 2 },
    { row: 2, col: 0 },
    { row: 0, col: 1 },
    { row: 1, col: 1 },
  ];

  const addition = candidates.find((c) => !occupied.has(`${c.row},${c.col}`)) ?? {
    row: 0,
    col: task.shape.length,
  };

  const nextShape = [...task.shape, addition];
  const nextCount = nextShape.length;

  return {
    ...task,
    category,
    shape: nextShape,
    cellCount: nextCount,
    cellsLabel: formatCellsLabel(nextCount),
    returnedFromKal: true,
    grownFromCells: task.cellCount,
    originDay: task.originDay ?? fromDay,
    isUrgent: true,
    note: 'Returned heavier from yesterday’s red thread.',
    whyMatters: `Postponed from Day ${task.originDay ?? fromDay ?? '?'} — costs more of your schedule now.`,
  };
}

/**
 * Build the incoming task deck for the next day based on difficulty, real choices,
 * weather, relationships, printing dependency, and postponed red-thread tasks.
 */
export function buildIncomingTasksForDay(params: {
  nextDay: number;
  deferredTasks: TaskPiece[];
  raviTrust?: number;
  meeraTrust?: number;
  phoneStatus?: PhoneStatus;
  storyFlags?: string[];
  difficulty?: DifficultyMode;
  printed?: boolean;
}): TaskPiece[] {
  const {
    nextDay,
    deferredTasks,
    raviTrust = 0,
    meeraTrust = 0,
    phoneStatus = 'working',
    storyFlags = [],
    difficulty = 'hard',
    printed = false,
  } = params;

  const cfg = getDifficultyConfig(difficulty);
  const currentDay = Math.max(1, nextDay - 1);
  const rainy = isDayRainy(nextDay);
  const returned = deferredTasks.map((t) => growTaskForTomorrow(t, currentDay));
  const fresh: TaskPiece[] = [];

  // Always offer today's daily FOOD choice (skip = hungry fog tomorrow!)
  fresh.push(makeFoodTask(nextDay, difficulty));

  if (nextDay === 2) {
    fresh.push({
      id: 'd2-laundry',
      title: 'LAUNDRY',
      costLabel: `₹${cfg.laundryCost}`,
      costValue: cfg.laundryCost,
      cellCount: 2,
      cellsLabel: 'Two cells',
      colorKey: 'green',
      shape: [
        { row: 0, col: 0 },
        { row: 1, col: 0 },
      ],
      note: 'Lab coat & shirts before Wednesday.',
      whyMatters: 'Optional errand — saves money if skipped.',
      onCompleteText: 'Calm morning (+2 Prep).',
      onDeferText: 'Grows +1 cell tomorrow.',
      onRefuseText: 'Saves ₹ for exam fee.',
      energyCost: 1,
      category: 'laundry',
      originDay: 2,
      isOptional: true,
      effects: { readiness: 2 },
    });
    fresh.push({
      id: 'd2-study',
      title: 'STUDY II',
      costLabel: 'Free',
      costValue: 0,
      cellCount: 3,
      cellsLabel: 'Three cells',
      colorKey: 'purple',
      shape: [
        { row: 0, col: 0 },
        { row: 0, col: 1 },
        { row: 1, col: 1 },
      ],
      note: 'Derivations & solved examples (R to rotate).',
      whyMatters: 'High-value study before Wednesday’s shift drains energy.',
      onCompleteText: `Prep +${cfg.studyBaseGain} (scaled by energy).`,
      onDeferText: 'Grows to 4 cells · Prep -3.',
      onRefuseText: 'Drops behind (-5 Prep).',
      energyCost: 2,
      category: 'study',
      originDay: 2,
      effects: { readiness: cfg.studyBaseGain },
      deferReadinessPenalty: -3,
      refuseReadinessPenalty: -5,
    });
  } else if (nextDay === 3) {
    fresh.push({
      id: 'd3-print',
      title: 'PRINTING',
      costLabel: `₹${cfg.printCost}`,
      costValue: cfg.printCost,
      cellCount: 2,
      cellsLabel: 'Two cells',
      colorKey: 'marigold',
      shape: [
        { row: 0, col: 0 },
        { row: 1, col: 0 },
      ],
      note: 'Lab record copies — due by Friday!',
      whyMatters: 'Unlocks 100% study efficiency (without it, study runs at 0.8×).',
      onCompleteText: 'Lab cleared · Prep +5 · unlocks full study.',
      onDeferText: 'Grows +1 cell · risk ₹+25 late print.',
      onRefuseText: 'Study penalized 0.8× · Prep -5.',
      energyCost: 1,
      category: 'printing',
      originDay: 3,
      dueDay: 5,
      isUrgent: true,
      effects: { readiness: 5 },
      deferReadinessPenalty: -2,
      refuseReadinessPenalty: -5,
    });
    fresh.push({
      id: 'd3-chai',
      title: 'CHAI & REST',
      costLabel: 'Free',
      costValue: 0,
      cellCount: 1,
      cellsLabel: 'One cell',
      colorKey: 'green',
      shape: [{ row: 0, col: 0 }],
      note: 'Ravi covers tapri chai out of the rain.',
      whyMatters: 'Recovers tomorrow’s energy cap & steadies Ravi.',
      onCompleteText: 'Ravi +1 · restores stamina cap.',
      onDeferText: 'Grows +1 cell.',
      onRefuseText: 'Ravi -1.',
      energyCost: 0,
      category: 'rest',
      character: 'ravi',
      originDay: 3,
      effects: { raviTrust: 1, readiness: 2, energyTomorrowDelta: 1 },
      refuseRaviPenalty: -1,
    });
    fresh.push({
      id: 'd3-study',
      title: 'STUDY III',
      costLabel: 'Free',
      costValue: 0,
      cellCount: 2,
      cellsLabel: 'Two cells',
      colorKey: 'purple',
      shape: [
        { row: 0, col: 0 },
        { row: 0, col: 1 },
      ],
      note: 'Quick evening review between raindrops.',
      whyMatters: 'Keeps momentum against nightly forgetting decay.',
      onCompleteText: `Prep +${Math.max(7, cfg.studyBaseGain - 2)} (energy scaled).`,
      onDeferText: 'Grows +1 cell · Prep -3.',
      onRefuseText: 'Drops -4 Prep.',
      energyCost: 1,
      category: 'study',
      originDay: 3,
      dependsOnPrint: true,
      effects: { readiness: Math.max(7, cfg.studyBaseGain - 2) },
      deferReadinessPenalty: -3,
      refuseReadinessPenalty: -4,
    });
  } else if (nextDay === 4) {
    fresh.push({
      id: 'd4-nap',
      title: 'POWER NAP',
      costLabel: 'Free',
      costValue: 0,
      cellCount: 2,
      cellsLabel: 'Two cells',
      colorKey: 'green',
      shape: [
        { row: 0, col: 0 },
        { row: 0, col: 1 },
      ],
      note: 'Recover after Wednesday’s shift or rain.',
      whyMatters: 'Restores +1 energy cap for Friday’s heavy study.',
      onCompleteText: 'Restores +1 stamina cap tomorrow.',
      onDeferText: 'Grows +1 cell.',
      onRefuseText: 'Pushes through tired.',
      energyCost: 0,
      category: 'rest',
      originDay: 4,
      effects: { energyTomorrowDelta: 1 },
    });
    fresh.push({
      id: 'd4-home',
      title: 'CALL HOME',
      costLabel: 'Free',
      costValue: 0,
      cellCount: 1,
      cellsLabel: 'One cell',
      colorKey: 'green',
      shape: [{ row: 0, col: 0 }],
      note: 'Short call before Maa worries.',
      whyMatters: 'Steadies calm without costing a rupee.',
      onCompleteText: 'Prep +2 · Ravi +1 mood.',
      onDeferText: 'Grows +1 cell.',
      onRefuseText: 'Quiet guilt.',
      energyCost: 0,
      category: 'friendship',
      originDay: 4,
      effects: { readiness: 2, raviTrust: 1 },
    });
    fresh.push({
      id: 'd4-study',
      title: 'STUDY IV',
      costLabel: 'Free',
      costValue: 0,
      cellCount: 3,
      cellsLabel: 'Three cells',
      colorKey: 'purple',
      shape: [
        { row: 0, col: 0 },
        { row: 1, col: 0 },
        { row: 2, col: 0 },
      ],
      note: 'Longest unit on the syllabus (press R to rotate).',
      whyMatters: 'Major prep jump before Friday’s mock.',
      onCompleteText: `Prep +${cfg.studyBaseGain} (scaled by energy).`,
      onDeferText: 'Grows to 4 cells · Prep -4.',
      onRefuseText: 'Exam gap (-5 Prep).',
      energyCost: 2,
      category: 'study',
      originDay: 4,
      dependsOnPrint: true,
      effects: { readiness: cfg.studyBaseGain },
      deferReadinessPenalty: -4,
      refuseReadinessPenalty: -5,
    });
  } else if (nextDay === 5) {
    // Temp phone tape gives out reliably on Day 5 morning — player chooses to reseal or lose early-bird discount
    if (phoneStatus === 'temp') {
      fresh.push({
        id: 'd5-reseal-phone',
        title: 'RESEAL PHONE',
        costLabel: `₹${cfg.phoneResealCost}`,
        costValue: cfg.phoneResealCost,
        cellCount: 1,
        cellsLabel: 'One cell',
        colorKey: 'coral',
        shape: [{ row: 0, col: 0 }],
        note: 'Day 2 tape peeled off — reseal before Saturday’s fee slot!',
        whyMatters: `Unlocks ₹${cfg.feeEarlyBird} early-bird fee instead of ₹${cfg.feeStandard}.`,
        onCompleteText: 'Phone restored · Early-bird fee saved!',
        onDeferText: 'Stays broken tomorrow · -4 Prep.',
        onRefuseText: `Forfeits early-bird (₹${cfg.feeStandard}) · Prep -6 · Meera -1.`,
        energyCost: 1,
        category: 'phone',
        originDay: 5,
        dueDay: 5,
        isUrgent: true,
        effects: { phoneFix: true },
        deferReadinessPenalty: -4,
        refuseReadinessPenalty: -6,
        refuseMeeraPenalty: -1,
      });
    } else if (raviTrust >= 2 && storyFlags.includes('ravi_birthday_kept')) {
      fresh.push({
        id: 'd5-ravi-past-papers',
        title: 'PAST PAPERS',
        costLabel: 'Free · +₹40',
        costValue: 0,
        incomeValue: 40,
        cellCount: 1,
        cellsLabel: 'One cell',
        colorKey: 'green',
        shape: [{ row: 0, col: 0 }],
        note: 'Ravi slipped solved senior papers under your door!',
        whyMatters: 'Earned because you showed up on his birthday.',
        onCompleteText: '+₹40 cash · Prep +9!',
        onDeferText: 'Waits till Saturday.',
        onRefuseText: 'Misses shortcut.',
        energyCost: 0,
        category: 'study',
        character: 'ravi',
        originDay: 5,
        effects: { readiness: 9, moneyDelta: 40 },
      });
    } else if (!printed && !returned.some((t) => inferTaskCategory(t) === 'printing')) {
      fresh.push({
        id: 'd5-late-print',
        title: 'LATE PRINT',
        costLabel: `₹${cfg.printCost + cfg.latePrintExtra}`,
        costValue: cfg.printCost + cfg.latePrintExtra,
        cellCount: 2,
        cellsLabel: 'Two cells',
        colorKey: 'coral',
        shape: [
          { row: 0, col: 0 },
          { row: 0, col: 1 },
        ],
        note: 'Rush print shop surcharge — deadline today!',
        whyMatters: 'Unlocks full study efficiency for Sat & Sun.',
        onCompleteText: 'Unlocks 100% study · Prep +4.',
        onDeferText: 'Permanent 0.8× study drag.',
        onRefuseText: 'Study stays 0.8× · Prep -5.',
        energyCost: 1,
        category: 'printing',
        originDay: 5,
        dueDay: 5,
        isUrgent: true,
        effects: { readiness: 4 },
        refuseReadinessPenalty: -5,
      });
    } else {
      const autoCost = cfg.autoCost + (rainy ? cfg.rainAutoExtra : 0);
      fresh.push({
        id: 'd5-lib-auto',
        title: 'LIB AUTO',
        costLabel: `₹${autoCost}`,
        costValue: autoCost,
        cellCount: 2,
        cellsLabel: 'Two cells',
        colorKey: 'marigold',
        shape: [
          { row: 0, col: 0 },
          { row: 0, col: 1 },
        ],
        note: 'Optional auto to borrow reference book.',
        whyMatters: 'Helpful boost, or skip to protect Saturday’s fee.',
        onCompleteText: 'Prep +4.',
        onDeferText: 'Grows +1 cell.',
        onRefuseText: 'Saves cash for Saturday.',
        energyCost: 1,
        category: 'travel',
        originDay: 5,
        isOptional: true,
        effects: { readiness: 4 },
      });
    }

    // If temp phone replaced past papers slot, still honor Ravi's loyalty reward!
    if (
      phoneStatus === 'temp' &&
      raviTrust >= 2 &&
      storyFlags.includes('ravi_birthday_kept')
    ) {
      fresh.push({
        id: 'd5-ravi-past-papers',
        title: 'PAST PAPERS',
        costLabel: 'Free · +₹40',
        costValue: 0,
        incomeValue: 40,
        cellCount: 1,
        cellsLabel: 'One cell',
        colorKey: 'green',
        shape: [{ row: 0, col: 0 }],
        note: 'Ravi slipped solved senior papers under your door!',
        whyMatters: 'Earned because you showed up on his birthday.',
        onCompleteText: '+₹40 cash · Prep +9!',
        onDeferText: 'Waits till Saturday.',
        onRefuseText: 'Misses shortcut.',
        energyCost: 0,
        category: 'study',
        character: 'ravi',
        originDay: 5,
        effects: { readiness: 9, moneyDelta: 40 },
      });
    }

    fresh.push({
      id: 'd5-mock-study',
      title: 'MOCK PAPER',
      costLabel: 'Free',
      costValue: 0,
      cellCount: 3,
      cellsLabel: 'Three cells',
      colorKey: 'purple',
      shape: [
        { row: 0, col: 0 },
        { row: 1, col: 0 },
        { row: 1, col: 1 },
      ],
      note: 'Timed practice paper (press R to rotate).',
      whyMatters: 'Reveals weak spots before fee day.',
      onCompleteText: `Prep +${cfg.studyBaseGain + 1} (energy scaled).`,
      onDeferText: 'Grows to 4 cells · Prep -4.',
      onRefuseText: 'Prep -5.',
      energyCost: 2,
      category: 'study',
      originDay: 5,
      dependsOnPrint: true,
      effects: { readiness: cfg.studyBaseGain + 1 },
      deferReadinessPenalty: -4,
      refuseReadinessPenalty: -5,
    });
  } else if (nextDay === 6) {
    const hasDiscount =
      (storyFlags.includes('helped_meera_d5') || meeraTrust >= 2) &&
      phoneStatus !== 'broken';
    const feeValue = hasDiscount ? cfg.feeEarlyBird : cfg.feeStandard;
    const feeCells = hasDiscount && !storyFlags.includes('fee_late_slot') ? 1 : 2;
    const alreadyFee = returned.some((t) => inferTaskCategory(t) === 'exam_fee');
    if (!alreadyFee) {
      fresh.push({
        id: 'd6-exam-fee',
        title: 'EXAM FEE',
        costLabel: `₹${feeValue}`,
        costValue: feeValue,
        cellCount: feeCells,
        cellsLabel: formatCellsLabel(feeCells),
        colorKey: 'coral',
        shape:
          feeCells === 2
            ? [
                { row: 0, col: 0 },
                { row: 0, col: 1 },
              ]
            : [{ row: 0, col: 0 }],
        note: hasDiscount
          ? `Early-bird ₹${feeValue} slot unlocked by Meera!`
          : `Standard ₹${feeValue} counter — late fee spikes to ₹${cfg.feeLate} Sunday!`,
        whyMatters: 'Required to stamp your Hall Ticket for Sunday’s exam.',
        onCompleteText: 'Stamps Hall Ticket PAID!',
        onDeferText: `Spikes to ₹${cfg.feeLate} tomorrow!`,
        onRefuseText: 'Bars you from clean exam pass.',
        energyCost: 1,
        category: 'exam_fee',
        originDay: 6,
        dueDay: 6,
        isUrgent: true,
        effects: { readiness: 3 },
      });
    }
    fresh.push({
      id: 'd6-revision',
      title: 'REVISION',
      costLabel: 'Free',
      costValue: 0,
      cellCount: 3,
      cellsLabel: 'Three cells',
      colorKey: 'purple',
      shape: [
        { row: 0, col: 0 },
        { row: 0, col: 1 },
        { row: 1, col: 0 },
      ],
      note: 'Final heavy revision night (press R to rotate).',
      whyMatters: 'Strongest late push toward your target readiness.',
      onCompleteText: `Prep +${cfg.studyBaseGain + 2} (energy scaled).`,
      onDeferText: 'Spills into Sunday.',
      onRefuseText: 'Prep -5.',
      energyCost: 2,
      category: 'study',
      originDay: 6,
      dependsOnPrint: true,
      effects: { readiness: cfg.studyBaseGain + 2 },
      deferReadinessPenalty: -4,
      refuseReadinessPenalty: -5,
    });
    fresh.push({
      id: 'd6-rest',
      title: 'POWER NAP',
      costLabel: 'Free',
      costValue: 0,
      cellCount: 2,
      cellsLabel: 'Two cells',
      colorKey: 'green',
      shape: [
        { row: 0, col: 0 },
        { row: 1, col: 0 },
      ],
      note: 'Rest before Sunday morning.',
      whyMatters: 'Protects final exam energy cap.',
      onCompleteText: 'Restores +1 stamina cap Sunday.',
      onDeferText: 'Skips recovery.',
      onRefuseText: 'Fatigued exam morning.',
      energyCost: 0,
      category: 'rest',
      originDay: 6,
      effects: { energyTomorrowDelta: 1 },
    });
  } else if (nextDay === 7) {
    // Late fee spike if unpaid!
    const returningFee = returned.find((t) => inferTaskCategory(t) === 'exam_fee');
    if (returningFee) {
      returningFee.costValue = cfg.feeLate;
      returningFee.costLabel = `₹${cfg.feeLate}`;
      returningFee.note = `LATE PENALTY fee — last chance before Hall B!`;
      returningFee.dueDay = 7;
      returningFee.isUrgent = true;
    }
    fresh.push({
      id: 'd7-rent',
      title: 'HOSTEL RENT',
      costLabel: `₹${cfg.rentCost}`,
      costValue: cfg.rentCost,
      cellCount: 2,
      cellsLabel: 'Two cells',
      colorKey: 'marigold',
      shape: [
        { row: 0, col: 0 },
        { row: 0, col: 1 },
      ],
      note: 'Warden’s ledger closes tonight — required for clean win.',
      whyMatters: 'Unpaid rent turns even a passing week into a costly survival.',
      onCompleteText: 'Room secured for next month.',
      onDeferText: 'Final day.',
      onRefuseText: 'Eviction threat on ending.',
      energyCost: 1,
      category: 'rent',
      originDay: 7,
      dueDay: 7,
      isUrgent: true,
    });
    fresh.push({
      id: 'd7-final-rev',
      title: 'FINAL REV',
      costLabel: 'Free',
      costValue: 0,
      cellCount: 3,
      cellsLabel: 'Three cells',
      colorKey: 'purple',
      shape: [
        { row: 0, col: 0 },
        { row: 1, col: 0 },
        { row: 1, col: 1 },
      ],
      note: 'Last formula pass before Hall B bell.',
      whyMatters: 'Final push to clear target readiness.',
      onCompleteText: `Prep +${cfg.studyBaseGain} (energy scaled).`,
      onDeferText: 'Final day.',
      onRefuseText: 'Enters Hall B colder.',
      energyCost: 2,
      category: 'study',
      originDay: 7,
      dependsOnPrint: true,
      effects: { readiness: cfg.studyBaseGain },
    });
  }

  // Keep returned red-thread tasks visible + fresh deck up to 4 cards (always keep urgent/fee/rent)
  const maxAllowed = 4;
  const combined = [...returned, ...fresh];
  if (combined.length <= maxAllowed) return combined;

  const urgentRank = (t: TaskPiece): number => {
    const cat = inferTaskCategory(t);
    if (cat === 'exam_fee') return 0;
    if (cat === 'rent') return 1;
    if (cat === 'food') return 2;
    return 3;
  };
  const urgent = combined
    .filter(
      (t) =>
        t.isUrgent ||
        inferTaskCategory(t) === 'exam_fee' ||
        inferTaskCategory(t) === 'rent' ||
        inferTaskCategory(t) === 'food'
    )
    .sort((a, b) => urgentRank(a) - urgentRank(b));
  const rest = combined.filter((t) => !urgent.includes(t));
  return [...urgent, ...rest].slice(0, maxAllowed);
}

export const WEEK_DAYS = [
  { day: 1, short: 'Mon', label: 'Start' },
  { day: 2, short: 'Tue', label: 'Phone' },
  { day: 3, short: 'Wed', label: 'Rain' },
  { day: 4, short: 'Thu', label: 'Bday' },
  { day: 5, short: 'Fri', label: 'Echo' },
  { day: 6, short: 'Sat', label: 'Fee' },
  { day: 7, short: 'Sun', label: 'Exam' },
];

export const ROW_TIME_LABELS = ['8 AM', '11 AM', '3 PM', '7 PM'];
export const COL_SLOT_LABELS = ['I', 'II', 'III', 'IV'];

export const TOMORROW_QUOTE = 'Every choice today changes tomorrow’s page.';
export const INITIAL_BUDGET = 500;
export const TOTAL_DAYS = 7;
export const TOTAL_ENERGY = 4;
