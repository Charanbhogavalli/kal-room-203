import React from 'react';
import { PhoneStatus, TaskPiece } from '../types/game';
import { TOMORROW_QUOTE, TOTAL_DAYS } from '../data/prototypeData';
import { BrassPin } from './DeskProps';

interface TomorrowPanelProps {
  currentDay: number;
  deferredTasks: TaskPiece[];
  storyFlags?: string[];
  phoneStatus?: PhoneStatus;
  raviTrust?: number;
  meeraTrust?: number;
  tomorrowEnergyCap?: number;
  pulseActive?: boolean;
  // Weekend goal & bill runway (live clarity from Day 1)
  currentMoney?: number;
  readiness?: number;
  targetReadiness?: number;
  examFeePaid?: boolean;
  examFeeDue?: number;
  rentPaid?: boolean;
  rentDue?: number;
  debt?: number;
}

export const TomorrowPanel: React.FC<TomorrowPanelProps> = ({
  currentDay,
  deferredTasks,
  storyFlags = [],
  phoneStatus = 'working',
  raviTrust = 0,
  meeraTrust = 0,
  tomorrowEnergyCap = 4,
  pulseActive = false,
  currentMoney = 0,
  readiness = 0,
  targetReadiness = 72,
  examFeePaid = false,
  examFeeDue = 140,
  rentPaid = false,
  rentDue = 120,
  debt = 0,
}) => {
  const billsLeft = (examFeePaid ? 0 : examFeeDue) + (rentPaid ? 0 : rentDue) + debt;
  const safeSpend = currentMoney - billsLeft;
  const prepMet = readiness >= targetReadiness;
  const nextDay = Math.min(TOTAL_DAYS, currentDay + 1);
  const paddedNext = String(nextDay).padStart(2, '0');
  const isFinalDay = currentDay >= TOTAL_DAYS;

  const activeThreads: string[] = [];
  if (phoneStatus === 'broken') {
    activeThreads.push('Phone off → no ₹100 early fee discount.');
  } else if (storyFlags.includes('helped_meera_d5') && currentDay <= 6) {
    activeThreads.push('Meera’s shortcut → ₹100 early exam fee.');
  }
  if (currentDay === 3 && storyFlags.includes('worked_shift_d3')) {
    activeThreads.push('Canteen shift → Day 04 starts at 3/4 energy.');
  } else if (!isFinalDay && tomorrowEnergyCap < 4) {
    activeThreads.push(`Exhausted → Day ${paddedNext} starts at ${tomorrowEnergyCap}/4 energy.`);
  }
  if (storyFlags.includes('ravi_birthday_kept') && currentDay === 4) {
    activeThreads.push('Ravi remembers tonight on Friday.');
  } else if (raviTrust <= -1 && currentDay < 5) {
    activeThreads.push('Ravi is distant — Friday notes take longer.');
  }
  if (activeThreads.length === 0 && meeraTrust >= 2 && currentDay <= 6) {
    activeThreads.push('Meera has your back before Saturday’s fee.');
  }

  return (
    <aside
      aria-label="Tomorrow Calendar Page"
      className="relative"
      style={{
        transform: 'rotate(1.25deg)',
      }}
    >
      {/* Brass/Coral thread anchor pin */}
      <BrassPin
        color="coral"
        className="absolute -left-1.5 top-9 z-20 hidden lg:inline-block"
      />
      <BrassPin
        color="coral"
        className="absolute -top-1.5 left-1/2 z-20 -translate-x-1/2 lg:hidden"
      />

      <div
        className={`kal-paper-surface kal-paper-grain kal-torn-top relative rounded-b-[5px] border border-[#795B43]/36 px-4 pb-3.5 pt-4 ${
          pulseActive ? 'kal-tomorrow-receive' : ''
        }`}
        style={{
          boxShadow: 'var(--shadow-paper-slip)',
        }}
      >
        <div className="flex items-baseline justify-between border-b border-dashed border-[#243B62]/24 pb-2">
          <div>
            <span className="font-mono-tabular block text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#C93D45]">
              {isFinalDay ? 'Week Ends' : `Kal · Day ${paddedNext}`}
            </span>
            <h2 className="font-display mt-0.5 text-[17px] font-semibold leading-tight text-[#243B62]">
              {isFinalDay ? 'After Sunday' : 'Tomorrow'}
            </h2>
          </div>

          {/* Mini 4x4 ghost calendar preview */}
          <div
            aria-hidden="true"
            className="grid grid-cols-4 gap-[3px] rounded-[2px] border border-[#243B62]/18 bg-[#EFE0C3]/65 p-1"
          >
            {Array.from({ length: 16 }).map((_, i) => (
              <span
                key={i}
                className={`h-2 w-2 rounded-[1px] ${
                  i < 2 || (i >= 4 && i < 6)
                    ? 'bg-[#243B62]/22'
                    : deferredTasks.length > 0 && (i === 10 || i === 11)
                    ? 'bg-[#E65B62]/70'
                    : 'border border-dashed border-[#243B62]/22'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Deferred tasks connected visually by a miniature red thread */}
        {deferredTasks.length > 0 && (
          <div className="mt-2.5 space-y-1.5">
            {deferredTasks.map((t) => {
              const nextSize = Math.min(4, t.cellCount + 1);
              return (
                <div
                  key={t.id}
                  className="relative flex items-center justify-between rounded-[3px] border border-dashed border-[#C93D45]/60 bg-[#E65B62]/10 py-1.5 pl-4 pr-2.5 text-[11.5px] font-semibold text-[#8C262C]"
                >
                  <span
                    aria-hidden="true"
                    className="absolute -left-2 top-1/2 h-[2px] w-4 -translate-y-1/2 bg-[#C93D45]"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute left-1.5 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-[#C93D45]"
                  />
                  <span>{t.title}</span>
                  <span className="font-mono-tabular text-[10.5px] opacity-85">
                    {t.cellCount} → {nextSize} cells
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* Active persistent decision echoes */}
        {activeThreads.length > 0 ? (
          <ul className="mt-2.5 space-y-1 text-[11.5px] leading-snug text-[#243B62]/86">
            {activeThreads.slice(0, 2).map((line) => (
              <li key={line} className="flex items-start gap-1.5">
                <span aria-hidden="true" className="mt-[5px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#C93D45]" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="font-display mt-2.5 text-[12.5px] italic leading-relaxed text-[#243B62]/84">
            “{TOMORROW_QUOTE}”
          </p>
        )}

        {/* Weekend Bills & Win Checklist — makes the ₹500 trap instantly clear */}
        <div className="mt-2.5 border-t border-dashed border-[#243B62]/22 pt-2">
          <div className="flex items-baseline justify-between font-mono-tabular text-[9.5px] font-semibold uppercase tracking-[0.07em] text-[#243B62]/65">
            <span>To Win Sunday</span>
            <span className={safeSpend < 0 ? 'text-[#B8323A]' : 'text-[#51703E]'}>
              {safeSpend < 0 ? `Short ₹${Math.abs(safeSpend)}` : `Free ₹${safeSpend}`}
            </span>
          </div>
          <div className="mt-1.5 grid grid-cols-2 gap-x-2 gap-y-1 font-mono-tabular text-[10.5px]">
            <span className={prepMet ? 'text-[#51703E] font-semibold' : 'text-[#243B62]/80'}>
              {prepMet ? '✓' : '○'} Prep {readiness}/{targetReadiness}%
            </span>
            <span className={examFeePaid ? 'text-[#51703E] font-semibold' : 'text-[#243B62]/80'}>
              {examFeePaid ? '✓' : '○'} Fee ₹{examFeeDue}
            </span>
            <span className={rentPaid ? 'text-[#51703E] font-semibold' : 'text-[#243B62]/80'}>
              {rentPaid ? '✓' : '○'} Rent ₹{rentDue}
            </span>
            <span className={debt === 0 ? 'text-[#51703E] font-semibold' : 'text-[#B8323A] font-semibold'}>
              {debt === 0 ? '✓ Debt ₹0' : `○ Owe ₹${debt}`}
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
};
