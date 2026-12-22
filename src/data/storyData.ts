import { CharacterId, DifficultyMode, PhoneStatus, StoryEvent, DayRecord } from '../types/game';
import { getDifficultyConfig } from './difficultyData';

export const CHARACTER_META: Record<
  CharacterId,
  { name: string; role: string; color: string }
> = {
  ravi: {
    name: 'Ravi',
    role: 'Wingmate · Room 204',
    color: '#71965B',
  },
  meera: {
    name: 'Meera',
    role: 'Lab Partner · Row 2',
    color: '#7655A5',
  },
};

export const EXAM_TARGET_READINESS = 72;

export const DAY_TEASERS: Record<number, string> = {
  1: 'Tomorrow morning, your phone slips off the top bunk.',
  2: 'Wednesday brings monsoon rain, a power cut, and a ₹150 shift.',
  3: 'Ravi’s twenty-first birthday is Thursday evening.',
  4: 'Friday reveals who kept their promises—and a note under your door.',
  5: 'Saturday brings heavy rain and the 4 PM exam fee shutter.',
  6: 'Sunday morning: Hall B, hostel rent, and everything left behind.',
  7: 'Tonight, all seven pages meet across the desk.',
};

export function getStoryEventForDay(day: number, difficulty: DifficultyMode = 'hard'): StoryEvent {
  const cfg = getDifficultyConfig(difficulty);

  if (day === 1) {
    return {
      day: 1,
      kicker: 'Monday · 8:00 AM · Fresh Week',
      title: `Leaky tap bill (-₹${cfg.d1ShockCost}) & Ravi’s notes`,
      speaker: 'ravi',
      speakerRole: 'Wingmate · Room 204',
      prompt: `“Warden already cut ₹${cfg.d1ShockCost} for the broken wing tap. Before lectures start—lend me twenty minutes with your notes?”`,
      choices: [
        {
          id: 'd1_help_ravi',
          label: 'Share notes with Ravi',
          costBadge: `-₹${cfg.d1ShockCost} tap · Ravi +1 · Prep +2`,
          consequencePreview: 'Starts the week warmer. Ravi remembers loyalty on Friday.',
          moneyDelta: -cfg.d1ShockCost,
          raviTrustDelta: 1,
          readinessDelta: 2,
          addFlag: 'shared_notes_d1',
          feedbackLine: '“Lifesaver. I owe you chai—or senior past papers—later this week.”',
        },
        {
          id: 'd1_solo_lockin',
          label: 'Lock in and study solo',
          costBadge: `-₹${cfg.d1ShockCost} tap · Prep +5 · Ravi -1`,
          consequencePreview: 'Stronger Day 1 prep, though Room 204 stays quiet.',
          moneyDelta: -cfg.d1ShockCost,
          raviTrustDelta: -1,
          readinessDelta: 5,
          addFlag: 'solo_study_d1',
          feedbackLine: '“Fair enough. Guess I’ll figure out Chapter 2 myself.”',
        },
      ],
    };
  }

  if (day === 2) {
    return {
      day: 2,
      kicker: 'Tuesday · 9:15 AM · Phone Crisis',
      title: 'Dead screen on the hostel floor',
      speaker: 'meera',
      speakerRole: 'Lab Partner · Row 2',
      prompt:
        '“Your screen went black after slipping off the bunk. Prof. Rao is posting the revised blueprint tonight—and the fee counter notice changes fast.”',
      conditionalContext: ({ flags }) =>
        flags.includes('solo_study_d1')
          ? 'Ravi stayed inside with headphones on.'
          : 'Ravi offered to wait outside the repair shop with you.',
      choices: [
        {
          id: 'd2_fix_phone',
          label: 'Full screen repair (interactive fix)',
          costBadge: `-₹${cfg.phoneRepairCost} · Permanent Fix`,
          consequencePreview: 'Align 3 cracked strips to keep updates & Saturday early-bird fee safe.',
          moneyDelta: -cfg.phoneRepairCost,
          readinessDelta: 3,
          meeraTrustDelta: 1,
          phoneStatusAfter: 'repaired',
          addFlag: 'phone_fixed',
          feedbackLine: '“Screen’s alive again! I’ll ping you the second Rao uploads the sheet.”',
        },
        {
          id: 'd2_temp_phone',
          label: 'Temporary tape fix',
          costBadge: `-₹${cfg.phoneTempRepairCost} · Fails Day 5`,
          consequencePreview: `Saves cash today & catches Wed–Thu alerts, but tape peels off Friday (reseal costs ₹${cfg.phoneResealCost}).`,
          moneyDelta: -cfg.phoneTempRepairCost,
          readinessDelta: 1,
          phoneStatusAfter: 'temp',
          addFlag: 'phone_temp_fixed',
          feedbackLine: '“That tape’ll survive two days tops. Don’t act surprised Friday morning.”',
        },
        {
          id: 'd2_skip_phone',
          label: 'Stay offline & save cash',
          costBadge: `Save ₹${cfg.phoneRepairCost} · High Risk`,
          consequencePreview: 'Protects cash today, but loses Maa’s call, early fee discount & adds a manual notice run.',
          phoneStatusAfter: 'broken',
          addFlag: 'phone_broken',
          spawnTasks: [
            {
              title: 'NOTICE BOARD',
              costLabel: '₹30',
              costValue: 30,
              cellCount: 2,
              cellsLabel: 'Two cells',
              colorKey: 'coral',
              shape: [
                { row: 0, col: 0 },
                { row: 0, col: 1 },
              ],
              note: 'Copy notices manually in the corridor.',
              whyMatters: 'Due Day 3 — without a phone, this is your only syllabus update.',
              onCompleteText: 'Prep +4, catches notice.',
              onDeferText: 'Grows +1 cell · Prep -4.',
              onRefuseText: 'Misses update (-6 Prep).',
              energyCost: 1,
              category: 'printing',
              dueDay: 3,
              isUrgent: true,
              effects: { readiness: 4 },
              deferReadinessPenalty: -4,
              refuseReadinessPenalty: -6,
            },
          ],
          feedbackLine: '“Okay… just don’t blame me if Saturday’s counter catches you blind.”',
        },
      ],
    };
  }

  if (day === 3) {
    return {
      day: 3,
      kicker: 'Wednesday · 12:30 PM · Monsoon Rain',
      title: 'Canteen shift in the storm',
      speaker: 'ravi',
      speakerRole: 'Wingmate · Room 204',
      prompt: `“Heavy rain outside—canteen uncle needs help till 10 PM. ₹${cfg.shiftPay} cash tonight, though tomorrow wakes up heavy.”`,
      conditionalContext: ({ phoneStatus }) =>
        phoneStatus === 'broken'
          ? 'Your phone is dead—you can’t check if evening revision notes dropped.'
          : 'Meera texted: “Tonight’s rain makes autos ₹15 costlier too.”',
      choices: [
        {
          id: 'd3_take_shift',
          label: 'Work the evening shift',
          costBadge: `+₹${cfg.shiftPay} · -1 Energy Cap · -4 Prep`,
          consequencePreview: 'Crucial cash cushion before exam fee & rent, at heavy stamina & study cost.',
          moneyDelta: cfg.shiftPay,
          energyCapDelta: -1,
          readinessDelta: -4,
          addFlag: 'worked_shift_d3',
          feedbackLine: '“Rough night on your feet, boss. At least the wallet stops trembling.”',
        },
        {
          id: 'd3_preserve_energy',
          label: 'Keep the evening for rest & notes',
          costBadge: 'Keep Energy · Prep +3',
          consequencePreview: 'Protects Thursday’s stamina, though cash stays tight.',
          readinessDelta: 3,
          energyCapDelta: 0,
          addFlag: 'rested_d3',
          feedbackLine: '“Smart if you can afford it. You can’t write an exam on fumes.”',
        },
      ],
    };
  }

  if (day === 4) {
    return {
      day: 4,
      kicker: 'Thursday · 6:00 PM · Golden Dusk',
      title: 'Ravi’s twenty-first birthday',
      speaker: 'ravi',
      speakerRole: 'Wingmate · Room 204',
      prompt:
        '“Everyone’s pooling for a small cake on the terrace. Zero pressure—I know the fee shutter drops Saturday.”',
      conditionalContext: ({ raviTrust }) =>
        raviTrust >= 1
          ? 'He left a brass pin & spare chair beside the doorway for you.'
          : 'He stood half in the hallway shadow, bracing for another no.',
      choices: [
        {
          id: 'd4_birthday_join',
          label: 'Chip in for the cake & stay',
          costBadge: `-₹${cfg.bdayCost} · Ravi +2`,
          consequencePreview: 'Hurts your fee buffer now, but cements Ravi’s loyalty for Friday.',
          moneyDelta: -cfg.bdayCost,
          raviTrustDelta: 2,
          readinessDelta: 1,
          addFlag: 'ravi_birthday_kept',
          feedbackLine: '“You really didn’t have to spend that. Seriously… thank you, yaar.”',
        },
        {
          id: 'd4_birthday_skip',
          label: `Save ₹${cfg.bdayCost} for exam fee`,
          costBadge: `Save ₹${cfg.bdayCost} · Ravi -2`,
          consequencePreview: 'Protects rent & fee cash, but Ravi won’t forget easily.',
          raviTrustDelta: -2,
          readinessDelta: 3,
          addFlag: 'ravi_birthday_skipped',
          feedbackLine: '“Yeah, no worries. Good luck with the notes tonight.”',
        },
      ],
    };
  }

  if (day === 5) {
    return {
      day: 5,
      kicker: 'Friday · 10:00 AM · Echoes Return',
      title: 'What yesterday left behind',
      speaker: 'meera',
      speakerRole: 'Lab Partner · Row 2',
      prompt:
        '“I’m stuck on the last derivation before tomorrow’s fee desk opens. Walk me through it and I’ll get you into the early-bird line?”',
      conditionalContext: ({ raviTrust, phoneStatus, flags }) => {
        if (phoneStatus === 'temp') {
          return 'The tape on your cracked phone gave out this morning — reseal it today or lose the early-bird fee discount.';
        }
        if (raviTrust >= 2 && flags.includes('ravi_birthday_kept')) {
          return 'A folded note & solved senior papers waited under your door from Ravi.';
        }
        if (phoneStatus === 'broken') {
          return 'No phone meant chasing lab schedules manually all morning.';
        }
        if (raviTrust <= -1) {
          return 'Room 204’s door stayed shut all morning.';
        }
        return 'Saturday closes the exam fee window at 4 PM sharp.';
      },
      choices: [
        {
          id: 'd5_help_meera',
          label: 'Solve it together with Meera',
          costBadge: 'Meera +2 · Prep +4',
          consequencePreview: `Unlocks ₹${cfg.feeEarlyBird} early-bird exam fee (if phone works).`,
          meeraTrustDelta: 2,
          readinessDelta: 4,
          addFlag: 'helped_meera_d5',
          feedbackLine: '“That clicked immediately! Here—mark these exact questions for Sunday.”',
        },
        {
          id: 'd5_decline_meera',
          label: 'Decline politely & study solo',
          costBadge: 'Prep +2 · Meera -2',
          consequencePreview: 'Protects time now, but forfeits the early-bird discount.',
          meeraTrustDelta: -2,
          readinessDelta: 2,
          addFlag: 'declined_meera_d5',
          feedbackLine: '“Okay. I’ll ask the front bench instead. See you at the counter tomorrow.”',
        },
      ],
    };
  }

  if (day === 6) {
    return {
      day: 6,
      kicker: 'Saturday · 8:30 AM · Rain & Deadline',
      title: 'Exam fee shutter at 4 PM',
      speaker: 'meera',
      speakerRole: 'Lab Partner · Row 2',
      prompt:
        '“Rain’s pouring outside and the clerk shuts at four. Get the Hall Ticket stamped today or Sunday’s late fee hurts bad.”',
      conditionalContext: ({ flags, phoneStatus }) =>
        flags.includes('helped_meera_d5') && phoneStatus !== 'broken'
          ? `Early-bird slot unlocked: ₹${cfg.feeEarlyBird} (1 cell).`
          : `Standard counter fee: ₹${cfg.feeStandard} (2 cells). Late fee Sunday: ₹${cfg.feeLate}.`,
      choices: [
        {
          id: 'd6_go_early',
          label: 'Queue early for the stamp',
          costBadge: 'Fast slot · Prep +2',
          consequencePreview: 'Keeps your grid cleaner so you can still revise tonight.',
          addFlag: 'fee_early_slot',
          readinessDelta: 2,
          feedbackLine: '“Smart. Get that crimson stamp dry before the afternoon rush hits.”',
        },
        {
          id: 'd6_wait_afternoon',
          label: 'Study morning & risk afternoon line',
          costBadge: 'Prep +5 · 2-cell queue',
          consequencePreview: 'More study now, but the fee queue stretches across two cells.',
          addFlag: 'fee_late_slot',
          readinessDelta: 5,
          feedbackLine: '“Cutting it razor thin… don’t let the line eat your evening.”',
        },
      ],
    };
  }

  return {
    day: 7,
    kicker: 'Sunday · 7:15 AM · Final Morning',
    title: 'Before the Hall B bell',
    speaker: 'ravi',
    speakerRole: 'Wingmate · Room 204',
    prompt:
      '“The corridor feels unusually quiet today. Half an hour till Hall B—and the warden’s rent ledger closes tonight.”',
    conditionalContext: ({ raviTrust, meeraTrust }) => {
      if (raviTrust >= 2 && meeraTrust >= 1) {
        return 'Two cups of chai sit on your desk; Meera sent the seat row twice.';
      }
      if (raviTrust >= 1) {
        return 'Ravi left a spare blue pen beside your hall ticket.';
      }
      return 'You packed your hall ticket alone in the amber light.';
    },
    choices: [
      {
        id: 'd7_cram',
        label: 'Push through one last cram',
        costBadge: 'Prep +5 · -1 Energy',
        consequencePreview: 'Last desperate readiness surge right before the bell.',
        readinessDelta: 5,
        energyCapDelta: -1,
        addFlag: 'crammed_d7',
        feedbackLine: '“Deep breath. Drop the pen the second the bell rings.”',
      },
      {
        id: 'd7_eat_breathe',
        label: 'Steady breath & calm walk',
        costBadge: 'Prep +2 · +1 Energy',
        consequencePreview: 'Steps into Hall B clear-headed with stamina to close the week.',
        readinessDelta: 2,
        energyCapDelta: 1,
        addFlag: 'calm_exam_d7',
        feedbackLine: '“Honestly? That’s the bravest choice you made all week.”',
      },
    ],
  };
}

/**
 * Mid-day unexpected interruption events — state-aware, tense, never generic popups.
 */
export interface InterruptionChoice {
  id: string;
  label: string;
  badge: string;
  moneyDelta?: number;
  readinessDelta?: number;
  raviTrustDelta?: number;
  meeraTrustDelta?: number;
  energyCapDelta?: number;
  flag?: string;
  outcomeText: string;
}

export interface InterruptionEvent {
  id: string;
  day: number;
  kind: 'call' | 'door' | 'power_cut' | 'note';
  kicker: string;
  title: string;
  speaker: CharacterId | 'maa' | 'unknown';
  prompt: string;
  choices: [InterruptionChoice, InterruptionChoice];
}

export function getInterruptionForDay(params: {
  day: number;
  phoneStatus: PhoneStatus;
  raviTrust: number;
  money: number;
  seenIds: string[];
}): InterruptionEvent | null {
  const { day, phoneStatus, raviTrust, seenIds } = params;

  if (day === 3 && !seenIds.includes('int_d3_power_maa')) {
    return {
      id: 'int_d3_power_maa',
      day: 3,
      kind: 'power_cut',
      kicker: '8:40 PM · Power Cut & Buzzing Phone',
      title: phoneStatus === 'broken' ? 'Knock in the dark' : 'Maa is calling during the blackout',
      speaker: phoneStatus === 'broken' ? 'ravi' : 'maa',
      prompt:
        phoneStatus === 'broken'
          ? 'The ceiling fan groans to a stop in the dark. Ravi knocks holding a phone torch: “Emergency—you got ₹40? Or want to study by my torch?”'
          : 'The fan dies mid-sentence and the screen lights up the dark room: “Maa Calling…”. You’re halfway through Chapter 4.',
      choices:
        phoneStatus === 'broken'
          ? [
              {
                id: 'int_d3_torch',
                label: 'Borrow Ravi’s torch for an hour',
                badge: 'Prep +4 · Ravi +1',
                readinessDelta: 4,
                raviTrustDelta: 1,
                flag: 'd3_torch_ravi',
                outcomeText: 'You read by pale torchlight as rain hammered the iron grill.',
              },
              {
                id: 'int_d3_sleep_dark',
                label: 'Close the book & sleep early',
                badge: '+1 Tomorrow Energy',
                energyCapDelta: 1,
                outcomeText: 'You rested through the storm. The fan clicked back on at midnight.',
              },
            ]
          : [
              {
                id: 'int_d3_answer_maa',
                label: 'Answer Maa’s call',
                badge: '+₹50 UPI sent · Prep -2',
                moneyDelta: 50,
                readinessDelta: -2,
                flag: 'answered_maa_d3',
                outcomeText: '“Eat something proper tonight, beta.” Five minutes later, ₹50 hit your wallet.',
              },
              {
                id: 'int_d3_decline_maa',
                label: 'Mute phone & keep revising',
                badge: 'Prep +3 · Quiet guilt',
                readinessDelta: 3,
                flag: 'muted_maa_d3',
                outcomeText: 'The phone stopped vibrating face-down. The room felt louder after.',
              },
            ],
    };
  }

  if (day === 5 && !seenIds.includes('int_d5_door_note')) {
    return {
      id: 'int_d5_door_note',
      day: 5,
      kind: 'note',
      kicker: '11:10 AM · Slipped Under Door',
      title: raviTrust >= 1 ? 'A folded slip from Room 204' : 'An unknown slip under the door',
      speaker: raviTrust >= 1 ? 'ravi' : 'unknown',
      prompt:
        raviTrust >= 1
          ? 'Ravi slid a torn corner of lined paper under your door: “Found Prof. Rao’s last-year question hint. Trade 10 mins of notes check?”'
          : 'No knock—just a folded slip of blue carbon paper under the door. “Fee window shuts at 4 PM sharp tomorrow. Keep ₹40 back for prints.”',
      choices:
        raviTrust >= 1
          ? [
              {
                id: 'int_d5_swap',
                label: 'Swap & compare hints',
                badge: 'Prep +5 · Ravi +1',
                readinessDelta: 5,
                raviTrustDelta: 1,
                flag: 'd5_hint_swap',
                outcomeText: 'Two questions matched word-for-word. The dread loosened for an hour.',
              },
              {
                id: 'int_d5_keep_head',
                label: 'Keep head down on mock paper',
                badge: 'Prep +2',
                readinessDelta: 2,
                outcomeText: 'You kept grinding solo while footsteps faded past Room 204.',
              },
            ]
          : [
              {
                id: 'int_d5_follow_clue',
                label: 'Verify clue on corridor board',
                badge: 'Prep +3',
                readinessDelta: 3,
                flag: 'd5_unknown_clue',
                outcomeText: 'Whoever left it was right—the fee notice was stamped twice in red.',
              },
              {
                id: 'int_d5_ignore_slip',
                label: 'Toss it aside & focus',
                badge: 'Save stamina',
                outcomeText: 'You folded the slip back into your pencil box without checking.',
              },
            ],
    };
  }

  return null;
}

export function getCharacterReaction(params: {
  day: number;
  raviTrust: number;
  meeraTrust: number;
  record: DayRecord;
}): { speaker: CharacterId; line: string } {
  const { day, raviTrust, meeraTrust, record } = params;

  const skippedFriend = record.refusedTasks.some((t) => t.category === 'friendship');
  const helpedFriend = record.completedTasks.some((t) => t.category === 'friendship');
  const paidExamFee = record.completedTasks.some((t) => t.category === 'exam_fee');
  const skippedExamFee =
    record.refusedTasks.some((t) => t.category === 'exam_fee') ||
    record.deferredTasks.some((t) => t.category === 'exam_fee') ||
    record.unhandledTasks.some((t) => t.category === 'exam_fee');

  if (paidExamFee) {
    return {
      speaker: 'meera',
      line: '“Receipt stamped. Whatever happens Sunday, you earned your seat in Hall B.”',
    };
  }
  if (skippedExamFee && day >= 6) {
    return {
      speaker: 'meera',
      line: '“The counter shutter dropped at four. I kept looking back for you in the rain.”',
    };
  }
  if (helpedFriend) {
    return {
      speaker: 'ravi',
      line: '“Thanks for actually showing up. Weeks like this get loud without a friend.”',
    };
  }
  if (skippedFriend) {
    return {
      speaker: 'ravi',
      line: '“Caught your light off early. Guess we’ll talk after exams.”',
    };
  }
  if (record.energyRemaining === 0) {
    return {
      speaker: 'ravi',
      line: '“You barely lifted your head off the desk. Tomorrow’s gonna start heavy.”',
    };
  }
  if (record.deferredTasks.length >= 2) {
    return {
      speaker: 'meera',
      line: '“Careful pulling that much red thread—tomorrow never comes back the same size.”',
    };
  }
  if (day >= 5 && meeraTrust >= 2) {
    return {
      speaker: 'meera',
      line: '“Your notes look sharper than half the row. Hold the pace one more night.”',
    };
  }
  if (raviTrust <= -1) {
    return {
      speaker: 'ravi',
      line: '“Door’s shut if you need space, I guess. Goodnight.”',
    };
  }
  return {
    speaker: day % 2 === 0 ? 'meera' : 'ravi',
    line:
      record.completedTasks.length > 0
        ? '“Another page turned. One fewer thing staring back at sunrise.”'
        : '“Quiet night on the desk. Tomorrow won’t wait long.”',
  };
}
