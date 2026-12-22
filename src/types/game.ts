export type ScreenView = 'title' | 'game' | 'ending_transition' | 'ending';

export type TaskColorKey = 'coral' | 'marigold' | 'purple' | 'green' | 'ink';

export type TaskCategory =
  | 'food'
  | 'travel'
  | 'study'
  | 'laundry'
  | 'printing'
  | 'friendship'
  | 'exam_fee'
  | 'rent'
  | 'work'
  | 'rest'
  | 'phone'
  | 'exam';

export type CharacterId = 'ravi' | 'meera';

export type PhoneStatus = 'working' | 'broken' | 'repaired' | 'temp';

export type DifficultyMode = 'normal' | 'hard' | 'nightmare';

export type DebtSource = 'none' | 'ravi' | 'shop';

export type TaskRotation = 0 | 90 | 180 | 270;

export interface GridCoord {
  row: number;
  col: number;
}

export interface TaskEffects {
  readiness?: number; // + or - exam readiness (0..100)
  moneyDelta?: number; // +150 for earning shift, negative usually mirrors -costValue
  raviTrust?: number; // -2..+4
  meeraTrust?: number; // -2..+4
  energyTomorrowDelta?: number; // +1 restores cap, -1 causes burnout next day
  phoneFix?: boolean;
  unlockFlag?: string;
}

export interface TaskPiece {
  id: string;
  title: string;
  costLabel: string;
  costValue: number; // Positive cost deducted from budget; 0 for free/earning tasks
  incomeValue?: number; // Positive money earned when placed (e.g. +150 canteen shift)
  cellCount: number;
  cellsLabel: string;
  colorKey: TaskColorKey;
  shape: GridCoord[];
  note: string;
  whyMatters?: string;
  onCompleteText?: string;
  onDeferText?: string;
  onRefuseText?: string;
  energyCost: number;
  category?: TaskCategory;
  character?: CharacterId;
  effects?: TaskEffects;
  deferReadinessPenalty?: number;
  refuseReadinessPenalty?: number;
  refuseRaviPenalty?: number;
  refuseMeeraPenalty?: number;
  returnedFromKal?: boolean;
  grownFromCells?: number;
  originDay?: number;
  isUrgent?: boolean;
  dueDay?: number;
  isOptional?: boolean;
  dependsOnPrint?: boolean;
}

export interface FixedBlock {
  id: string;
  title: string;
  subtitle: string;
  row: number;
  col: number;
  rowSpan: number;
  colSpan: number;
}

export interface PlacedTask {
  taskId: string;
  anchorRow: number;
  anchorCol: number;
  rotation?: TaskRotation;
}

export interface GameSettings {
  soundEnabled: boolean;
  sunlightEnabled: boolean;
  view3dEnabled?: boolean;
  difficulty?: DifficultyMode;
}

export interface StoryChoice {
  id: string;
  label: string;
  costBadge?: string; // Clean unboxed text like "-₹120" or "+₹150"
  consequencePreview: string; // Brief honest preview of tradeoff
  moneyDelta?: number;
  readinessDelta?: number;
  raviTrustDelta?: number;
  meeraTrustDelta?: number;
  energyCapDelta?: number;
  phoneStatusAfter?: PhoneStatus;
  addFlag?: string;
  spawnTasks?: Omit<TaskPiece, 'id'>[];
  feedbackLine: string; // Immediate character reaction line
}

export interface StoryEvent {
  day: number;
  kicker: string;
  title: string;
  speaker: CharacterId;
  speakerRole: string;
  prompt: string;
  /** Optional dynamic note shown when earlier choices alter today's event */
  conditionalContext?: (state: {
    raviTrust: number;
    meeraTrust: number;
    phoneStatus: PhoneStatus;
    flags: string[];
  }) => string | null;
  choices: StoryChoice[];
}

export interface DayDecisionRecord {
  day: number;
  eventTitle: string;
  choiceId: string;
  choiceLabel: string;
  speaker: CharacterId;
  feedbackLine: string;
  moneyDelta?: number;
}

export interface DaySummaryData {
  day: number;
  nextDay: number;
  solvedCount: number;
  completedTitles: string[];
  spentMoney: number;
  earnedMoney: number;
  readinessDelta: number;
  nextReadiness: number;
  deferredTasks: TaskPiece[];
  refusedTitles: string[];
  remainingMoney: number;
  remainingEnergy: number;
  tomorrowEnergyCap: number;
  exhaustedWarning: boolean;
  affectedLine: string;
  affectedSpeaker: CharacterId;
  tomorrowTeaser: string;
  incomingTasks: TaskPiece[];
  warnings?: string[];
}

export interface RecordedTask {
  id: string;
  title: string;
  costValue: number;
  incomeValue: number;
  costLabel: string;
  cellCount: number;
  colorKey: TaskColorKey;
  category: TaskCategory;
  returnedFromKal: boolean;
  grownFromCells?: number;
  originDay: number;
  note: string;
}

export interface DayRecord {
  day: number;
  dayName: string;
  startBudget: number;
  endBudget: number;
  spentMoney: number;
  earnedMoney: number;
  energyRemaining: number;
  energyMax: number;
  energyUsed: number;
  readinessAfter: number;
  raviTrustAfter: number;
  meeraTrustAfter: number;
  decision?: DayDecisionRecord;
  completedTasks: RecordedTask[];
  deferredTasks: RecordedTask[];
  refusedTasks: RecordedTask[];
  unhandledTasks: RecordedTask[];
}

export type ConsequenceOutcome = 'completed' | 'postponed' | 'refused' | 'unhandled';

export interface ConsequenceLink {
  id: string;
  taskTitle: string;
  category: TaskCategory;
  fromDay: number;
  toDay: number;
  originalCells: number;
  returnedCells: number;
  outcome: ConsequenceOutcome;
}

export interface WeekSaveState {
  version: number;
  status: 'in_progress' | 'completed';
  day: number;
  carryBudget: number;
  examReadiness: number;
  raviTrust: number;
  meeraTrust: number;
  phoneStatus: PhoneStatus;
  energyCap: number; // Max energy today (3..4; drops after burnout or heavy shift)
  storyFlags: string[];
  dayChoices: DayDecisionRecord[];
  activeDayChoiceDone: boolean;
  dayTasks: TaskPiece[];
  placedTasks: PlacedTask[];
  deferredIds: string[];
  refusedIds: string[];
  dayRecords: DayRecord[];
  completedAt?: string;
  // v3 survival & suspense state (all optional for non-destructive migration)
  difficulty?: DifficultyMode;
  debt?: number;
  debtSource?: DebtSource;
  debtDueDay?: number;
  hungry?: boolean;
  printed?: boolean;
  foundHiddenNote?: boolean;
  interruptionEventsSeen?: string[];
  hasPowerCut?: boolean;
  isRaining?: boolean;
  // v4 hardcore failure & compounding state (optional for backward compatibility)
  energyDebtStreak?: number;
  studyPostponeCount?: number;
  friendRefuseStreak?: number;
  earlyFailure?: FailureEvidence;
}

export type FailureReason =
  | 'exam_fee_missed'
  | 'bankrupt_debt_spiral'
  | 'burnout_collapse'
  | 'schedule_collapse'
  | 'relationship_collapse'
  | 'exam_failed';

export interface FailureEvidence {
  reason: FailureReason;
  failedOnDay: number;
  headline: string;
  triggerDecision: string;
  contributingDecisions: string[];
  resourceSnapshot: {
    money: number;
    debt: number;
    readiness: number;
    targetReadiness: number;
    energyCap: number;
    raviTrust: number;
    meeraTrust: number;
    mealsSkipped: number;
  };
  whyUnrecoverable: string;
  preventiveAlternative: string;
}

export type EndingId =
  | 'excellent_survival'
  | 'made_it_through'
  | 'survived_at_what_cost'
  | 'survived_debt_exhaustion'
  | 'academic_lonely'
  | 'financial_survival_academic_fail'
  | 'tomorrow_caught_up'
  | 'different_kind_of_win'
  | 'complete_collapse';

export interface CharacterFinalOutcome {
  id: CharacterId;
  name: string;
  role: string;
  trust: number;
  standing: 'Close' | 'Warm' | 'Neutral' | 'Strained';
  closingLine: string;
}

export interface FinalWeekStats {
  startingBudget: number;
  finalMoneyRemaining: number;
  totalMoneySpent: number;
  totalMoneyEarned: number;
  examReadiness: number;
  examTargetReadiness: number;
  examPassed: boolean;
  phoneStatus: PhoneStatus;
  tasksCompleted: number;
  tasksRefused: number;
  tasksPostponed: number;
  tasksUnhandled: number;
  postponedTasksReturned: number;
  totalEnergyUsed: number;
  averageEnergyRemaining: number;
  lowEnergyDays: number;
  energyHistory: {
    day: number;
    dayName: string;
    energyRemaining: number;
    energyMax: number;
    energyUsed: number;
  }[];
  characters: CharacterFinalOutcome[];
  examFeeStatus: 'paid' | 'refused' | 'unpaid' | 'not_encountered';
  examFeeAmount: number;
  examFeePaidLate?: boolean;
  examPrepared: boolean;
  rentStatus: 'paid' | 'refused' | 'unpaid' | 'not_encountered';
  consequenceLinks: ConsequenceLink[];
  decisionEchoes: string[];
  unlockedOpportunities: string[];
  daysRecorded: number;
  difficulty?: DifficultyMode;
  debtRemaining?: number;
  debtSource?: DebtSource;
  mealsSkipped?: number;
  keyMoments?: { day: number; label: string; detail: string }[];
}

export interface EndingResult {
  id: EndingId;
  title: string;
  subtitle: string;
  narrative: string;
  accentColor: TaskColorKey;
  stats: FinalWeekStats;
  failureEvidence?: FailureEvidence;
  isEarlyFailure?: boolean;
}
