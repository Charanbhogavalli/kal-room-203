import { DifficultyMode, WeekSaveState } from '../types/game';
import { INITIAL_BUDGET, buildInitialDayTasks } from '../data/prototypeData';
import { getDifficultyConfig } from '../data/difficultyData';

const STORAGE_KEY = 'kal_week_save_v1';

export function createFreshWeekSave(difficulty: DifficultyMode = 'hard'): WeekSaveState {
  const cfg = getDifficultyConfig(difficulty);
  return {
    version: 4,
    status: 'in_progress',
    day: 1,
    carryBudget: INITIAL_BUDGET,
    examReadiness: cfg.startReadiness,
    raviTrust: 0,
    meeraTrust: 0,
    phoneStatus: 'working',
    energyCap: cfg.maxEnergy,
    storyFlags: [],
    dayChoices: [],
    activeDayChoiceDone: false,
    dayTasks: buildInitialDayTasks(difficulty),
    placedTasks: [],
    deferredIds: [],
    refusedIds: [],
    dayRecords: [],
    difficulty,
    debt: 0,
    debtSource: 'none',
    debtDueDay: 7,
    hungry: false,
    printed: false,
    foundHiddenNote: false,
    interruptionEventsSeen: [],
    hasPowerCut: false,
    isRaining: false,
    energyDebtStreak: 0,
    studyPostponeCount: 0,
    friendRefuseStreak: 0,
  };
}

export function loadWeekSave(): WeekSaveState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<WeekSaveState>;
    if (
      !parsed ||
      typeof parsed.day !== 'number' ||
      typeof parsed.carryBudget !== 'number' ||
      !Array.isArray(parsed.dayTasks) ||
      !Array.isArray(parsed.dayRecords)
    ) {
      return null;
    }

    const difficulty: DifficultyMode =
      parsed.difficulty === 'normal' || parsed.difficulty === 'nightmare'
        ? parsed.difficulty
        : 'hard';
    const cfg = getDifficultyConfig(difficulty);

    // Safe non-destructive migration from v1/v2 saves
    const migratedRecords = parsed.dayRecords.map((r) => ({
      ...r,
      earnedMoney: typeof r.earnedMoney === 'number' ? r.earnedMoney : 0,
      energyMax: typeof r.energyMax === 'number' ? r.energyMax : cfg.maxEnergy,
      readinessAfter: typeof r.readinessAfter === 'number' ? r.readinessAfter : 35,
      raviTrustAfter: typeof r.raviTrustAfter === 'number' ? r.raviTrustAfter : 0,
      meeraTrustAfter: typeof r.meeraTrustAfter === 'number' ? r.meeraTrustAfter : 0,
      completedTasks: Array.isArray(r.completedTasks)
        ? r.completedTasks.map((t) => ({
            ...t,
            incomeValue: typeof t.incomeValue === 'number' ? t.incomeValue : 0,
          }))
        : [],
      deferredTasks: Array.isArray(r.deferredTasks)
        ? r.deferredTasks.map((t) => ({
            ...t,
            incomeValue: typeof t.incomeValue === 'number' ? t.incomeValue : 0,
          }))
        : [],
      refusedTasks: Array.isArray(r.refusedTasks)
        ? r.refusedTasks.map((t) => ({
            ...t,
            incomeValue: typeof t.incomeValue === 'number' ? t.incomeValue : 0,
          }))
        : [],
      unhandledTasks: Array.isArray(r.unhandledTasks)
        ? r.unhandledTasks.map((t) => ({
            ...t,
            incomeValue: typeof t.incomeValue === 'number' ? t.incomeValue : 0,
          }))
        : [],
    }));

    return {
      version: 4,
      status: parsed.status === 'completed' ? 'completed' : 'in_progress',
      day: Math.min(7, Math.max(1, parsed.day)),
      carryBudget: Math.max(0, parsed.carryBudget),
      examReadiness:
        typeof parsed.examReadiness === 'number' ? parsed.examReadiness : cfg.startReadiness,
      raviTrust: typeof parsed.raviTrust === 'number' ? parsed.raviTrust : 0,
      meeraTrust: typeof parsed.meeraTrust === 'number' ? parsed.meeraTrust : 0,
      phoneStatus:
        parsed.phoneStatus === 'broken' ||
        parsed.phoneStatus === 'repaired' ||
        parsed.phoneStatus === 'temp'
          ? parsed.phoneStatus
          : 'working',
      energyCap:
        typeof parsed.energyCap === 'number'
          ? Math.min(cfg.maxEnergy, Math.max(1, parsed.energyCap))
          : cfg.maxEnergy,
      storyFlags: Array.isArray(parsed.storyFlags) ? parsed.storyFlags : [],
      dayChoices: Array.isArray(parsed.dayChoices) ? parsed.dayChoices : [],
      activeDayChoiceDone:
        typeof parsed.activeDayChoiceDone === 'boolean'
          ? parsed.activeDayChoiceDone
          : parsed.status === 'completed' || (parsed.placedTasks?.length ?? 0) > 0,
      dayTasks: parsed.dayTasks,
      placedTasks: Array.isArray(parsed.placedTasks) ? parsed.placedTasks : [],
      deferredIds: Array.isArray(parsed.deferredIds) ? parsed.deferredIds : [],
      refusedIds: Array.isArray(parsed.refusedIds) ? parsed.refusedIds : [],
      dayRecords: migratedRecords,
      completedAt: parsed.completedAt,
      difficulty,
      debt: typeof parsed.debt === 'number' ? Math.max(0, parsed.debt) : 0,
      debtSource:
        parsed.debtSource === 'ravi' || parsed.debtSource === 'shop'
          ? parsed.debtSource
          : 'none',
      debtDueDay: typeof parsed.debtDueDay === 'number' ? parsed.debtDueDay : 7,
      hungry: Boolean(parsed.hungry),
      printed: Boolean(parsed.printed),
      foundHiddenNote: Boolean(parsed.foundHiddenNote),
      interruptionEventsSeen: Array.isArray(parsed.interruptionEventsSeen)
        ? parsed.interruptionEventsSeen
        : [],
      hasPowerCut: Boolean(parsed.hasPowerCut),
      isRaining: Boolean(parsed.isRaining),
      energyDebtStreak:
        typeof parsed.energyDebtStreak === 'number' ? Math.max(0, parsed.energyDebtStreak) : 0,
      studyPostponeCount:
        typeof parsed.studyPostponeCount === 'number'
          ? Math.max(0, parsed.studyPostponeCount)
          : 0,
      friendRefuseStreak:
        typeof parsed.friendRefuseStreak === 'number'
          ? Math.max(0, parsed.friendRefuseStreak)
          : 0,
      earlyFailure: parsed.earlyFailure,
    };
  } catch {
    return null;
  }
}

export function saveWeekState(state: WeekSaveState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function clearWeekSave(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors gracefully
  }
}
