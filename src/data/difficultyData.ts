import { DifficultyMode, GridCoord, TaskRotation } from '../types/game';

export interface DifficultyConfig {
  id: DifficultyMode;
  label: string;
  tagline: string;
  targetReadiness: number;
  startReadiness: number;
  nightlyDecay: number;
  maxEnergy: number;
  rentCost: number;
  d1ShockCost: number;
  foodCost: number;
  phoneRepairCost: number;
  phoneTempRepairCost: number;
  phoneResealCost: number;
  shiftPay: number;
  bdayCost: number;
  printCost: number;
  latePrintExtra: number;
  autoCost: number;
  rainAutoExtra: number;
  laundryCost: number;
  feeStandard: number;
  feeEarlyBird: number;
  feeLate: number;
  studyBaseGain: number;
  borrowLimit: number;
  borrowShopInterest: number;
  shopOverdueFee: number;
  burnoutStreakLimit: number;
  postponeCollapseLimit: number;
  emergencyReserve: number;
}

export const DIFFICULTY_CONFIGS: Record<DifficultyMode, DifficultyConfig> = {
  normal: {
    id: 'normal',
    label: 'Normal',
    tagline: 'Challenging · Fair learning margin',
    targetReadiness: 68,
    startReadiness: 10,
    nightlyDecay: 3,
    maxEnergy: 4,
    rentCost: 115,
    d1ShockCost: 25,
    foodCost: 25,
    phoneRepairCost: 100,
    phoneTempRepairCost: 30,
    phoneResealCost: 85,
    shiftPay: 155,
    bdayCost: 85,
    printCost: 30,
    latePrintExtra: 25,
    autoCost: 20,
    rainAutoExtra: 10,
    laundryCost: 25,
    feeStandard: 135,
    feeEarlyBird: 90,
    feeLate: 185,
    studyBaseGain: 10,
    borrowLimit: 120,
    borrowShopInterest: 25,
    shopOverdueFee: 15,
    burnoutStreakLimit: 4,
    postponeCollapseLimit: 8,
    emergencyReserve: 40,
  },
  hard: {
    id: 'hard',
    label: 'Hard',
    tagline: 'Default · Real failure risk',
    targetReadiness: 74,
    startReadiness: 8,
    nightlyDecay: 4,
    maxEnergy: 4,
    rentCost: 125,
    d1ShockCost: 35,
    foodCost: 30,
    phoneRepairCost: 120,
    phoneTempRepairCost: 30,
    phoneResealCost: 100,
    shiftPay: 160,
    bdayCost: 95,
    printCost: 35,
    latePrintExtra: 30,
    autoCost: 25,
    rainAutoExtra: 15,
    laundryCost: 30,
    feeStandard: 150,
    feeEarlyBird: 100,
    feeLate: 205,
    studyBaseGain: 11,
    borrowLimit: 100,
    borrowShopInterest: 30,
    shopOverdueFee: 20,
    burnoutStreakLimit: 3,
    postponeCollapseLimit: 6,
    emergencyReserve: 40,
  },
  nightmare: {
    id: 'nightmare',
    label: 'Nightmare',
    tagline: 'Unforgiving · Little room for error',
    targetReadiness: 78,
    startReadiness: 6,
    nightlyDecay: 4,
    maxEnergy: 3,
    rentCost: 130,
    d1ShockCost: 40,
    foodCost: 30,
    phoneRepairCost: 120,
    phoneTempRepairCost: 30,
    phoneResealCost: 105,
    shiftPay: 170,
    bdayCost: 100,
    printCost: 35,
    latePrintExtra: 30,
    autoCost: 30,
    rainAutoExtra: 15,
    laundryCost: 35,
    feeStandard: 160,
    feeEarlyBird: 105,
    feeLate: 215,
    studyBaseGain: 14,
    borrowLimit: 90,
    borrowShopInterest: 30,
    shopOverdueFee: 25,
    burnoutStreakLimit: 3,
    postponeCollapseLimit: 5,
    emergencyReserve: 40,
  },
};

export function getDifficultyConfig(mode?: DifficultyMode): DifficultyConfig {
  return DIFFICULTY_CONFIGS[mode ?? 'hard'];
}

/** Energy efficiency multiplier for study/revision blocks */
export function getStudyEfficiencyMultiplier(params: {
  energyBefore: number;
  hungry: boolean;
  printed: boolean;
  isStudy: boolean;
}): { multiplier: number; reasonTags: string[] } {
  const { energyBefore, hungry, printed, isStudy } = params;
  if (!isStudy) return { multiplier: 1, reasonTags: [] };
  const tags: string[] = [];
  let mult = 1;
  if (energyBefore >= 3) {
    mult = 1.0;
  } else if (energyBefore === 2) {
    mult = 0.8;
    tags.push('Tired 80%');
  } else if (energyBefore === 1) {
    mult = 0.55;
    tags.push('Exhausted 55%');
  } else {
    mult = 0.3;
    tags.push('Drained 30%');
  }
  if (hungry) {
    mult *= 0.7;
    tags.push('Hungry ×0.7');
  }
  if (!printed) {
    mult *= 0.8;
    tags.push('No print ×0.8');
  }
  return { multiplier: mult, reasonTags: tags };
}

/** Rotate a piece's cell coordinates clockwise and normalize min row/col back to (0,0) */
export function rotateShape(shape: GridCoord[], rotation: TaskRotation = 0): GridCoord[] {
  const steps = ((rotation / 90) % 4 + 4) % 4;
  if (steps === 0) return shape.map((c) => ({ ...c }));

  let cur = shape.map((c) => ({ row: c.row, col: c.col }));
  for (let i = 0; i < steps; i++) {
    cur = cur.map((c) => ({ row: c.col, col: -c.row }));
    const minR = Math.min(...cur.map((c) => c.row));
    const minC = Math.min(...cur.map((c) => c.col));
    cur = cur.map((c) => ({ row: c.row - minR, col: c.col - minC }));
  }
  return cur;
}

export function isDayRainy(day: number): boolean {
  return day === 3 || day === 6;
}
