import React, { useEffect, useRef, useState } from 'react';
import { Settings, Zap, BookOpenText, Box } from 'lucide-react';
import { DifficultyMode } from '../types/game';
import { TOTAL_DAYS } from '../data/prototypeData';
import { getDifficultyConfig } from '../data/difficultyData';

interface GameHUDProps {
  day: number;
  money: number;
  energy: number;
  energyMax: number;
  examReadiness: number;
  difficulty?: DifficultyMode;
  hungry?: boolean;
  debt?: number;
  onOpenBorrow?: () => void;
  view3dEnabled?: boolean;
  onToggleRoomView?: () => void;
  onLogoClick: () => void;
  onOpenNote: () => void;
  onOpenSettings: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  day,
  money,
  energy,
  energyMax,
  examReadiness,
  difficulty = 'hard',
  hungry = false,
  debt = 0,
  onOpenBorrow,
  view3dEnabled = false,
  onToggleRoomView,
  onLogoClick,
  onOpenNote,
  onOpenSettings,
}) => {
  const targetReadiness = getDifficultyConfig(difficulty).targetReadiness;
  const paddedDay = String(day).padStart(2, '0');
  const paddedTotal = String(TOTAL_DAYS).padStart(2, '0');

  const prevMoneyRef = useRef<number>(money);
  const [moneyAnimKey, setMoneyAnimKey] = useState(0);
  const [deltaCue, setDeltaCue] = useState<{ amount: number; id: number } | null>(null);

  useEffect(() => {
    const prev = prevMoneyRef.current;
    if (money !== prev) {
      const diff = money - prev;
      prevMoneyRef.current = money;
      setMoneyAnimKey((k) => k + 1);
      setDeltaCue({ amount: diff, id: Date.now() });
      const timer = window.setTimeout(() => setDeltaCue(null), 1150);
      return () => window.clearTimeout(timer);
    }
  }, [money]);

  const readyMet = examReadiness >= targetReadiness;

  return (
    <header className="sticky top-0 z-30 w-full px-3 pt-2 sm:px-6 sm:pt-2.5">
      <div
        className="kal-paper-surface kal-paper-grain mx-auto flex h-12 max-w-[1160px] items-center justify-between gap-2 rounded-[5px] border border-[#795B43]/38 px-2.5 sm:h-[54px] sm:gap-5 sm:px-5"
        style={{
          boxShadow:
            '0 2px 0 rgba(121, 91, 67, 0.26), 0 10px 22px -8px rgba(18, 10, 4, 0.45)',
        }}
      >
        {/* Left: KAL Brand Mark */}
        <button
          type="button"
          onClick={onLogoClick}
          title="Return to title screen"
          className="kal-focus flex min-h-[44px] shrink-0 items-center gap-2 rounded-[3px] px-1 text-left transition-opacity hover:opacity-80 cursor-pointer"
        >
          <span className="font-display text-lg font-bold leading-none tracking-[-0.03em] text-[#243B62] sm:text-[1.45rem]">
            KAL
          </span>
        </button>

        {/* Center: Prominent Day · Budget · Exam Prep · Energy */}
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-6">
          {/* Day Counter */}
          <div className="flex items-baseline gap-1.5 whitespace-nowrap">
            <span className="hidden text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#243B62]/70 md:inline">
              Day
            </span>
            <span className="font-mono-tabular text-[13px] font-semibold tracking-tight text-[#243B62] sm:text-[17px]">
              <span className="sm:hidden">D</span>
              {paddedDay}
              <span className="text-[11px] text-[#243B62]/48 sm:text-[13px]">/{paddedTotal}</span>
            </span>
          </div>

          <span aria-hidden="true" className="h-4 w-px shrink-0 bg-[#243B62]/22" />

          {/* Money Display (click opens Kal Promise Loan Ledger) */}
          <button
            type="button"
            onClick={onOpenBorrow}
            title="Click to inspect emergency borrowing / debt"
            className="kal-focus relative flex items-baseline gap-1.5 rounded-[3px] px-1 whitespace-nowrap hover:bg-[#243B62]/6 cursor-pointer"
            aria-label={`Budget: ${money} rupees`}
          >
            <span className="hidden text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#243B62]/70 md:inline">
              Budget
            </span>
            <span
              key={moneyAnimKey}
              className={`font-mono-tabular text-[14px] font-semibold tracking-tight sm:text-[18px] ${
                moneyAnimKey > 0 ? 'kal-money-tick' : ''
              } ${
                deltaCue
                  ? deltaCue.amount < 0
                    ? 'text-[#B83D44]'
                    : 'text-[#51703E]'
                  : money <= 45 || debt > 0
                  ? 'text-[#B83D44]'
                  : 'text-[#243B62]'
              }`}
            >
              ₹{money}
            </span>
            {debt > 0 && (
              <span className="font-mono-tabular text-[10px] font-semibold text-[#B8323A]">
                -{debt}
              </span>
            )}

            {deltaCue && (
              <span
                key={deltaCue.id}
                aria-hidden="true"
                className={`kal-money-delta pointer-events-none absolute -bottom-4 right-0 font-mono-tabular text-[11px] font-semibold ${
                  deltaCue.amount < 0 ? 'text-[#E65B62]' : 'text-[#51703E]'
                }`}
              >
                {deltaCue.amount < 0 ? `-₹${Math.abs(deltaCue.amount)}` : `+₹${deltaCue.amount}`}
              </span>
            )}
          </button>

          <span aria-hidden="true" className="hidden h-4 w-px shrink-0 bg-[#243B62]/22 sm:inline-block" />

          {/* Exam Readiness (Core Goal!) */}
          <div
            className="hidden items-baseline gap-1.5 whitespace-nowrap sm:flex"
            aria-label={`Exam readiness: ${examReadiness} percent of ${targetReadiness} target`}
          >
            <span className="hidden text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#243B62]/70 md:inline">
              Exam
            </span>
            <span
              className={`font-mono-tabular text-[14px] font-semibold sm:text-[16px] ${
                readyMet ? 'text-[#51703E]' : 'text-[#7655A5]'
              }`}
            >
              {examReadiness}%
            </span>
            <span className="hidden font-mono-tabular text-[11px] text-[#243B62]/50 lg:inline">
              /{targetReadiness}%
            </span>
            {hungry && (
              <span className="font-mono-tabular text-[10px] font-semibold uppercase text-[#C93D45]">
                Hungry
              </span>
            )}
          </div>

          <span aria-hidden="true" className="hidden h-4 w-px shrink-0 bg-[#243B62]/22 sm:inline-block" />

          {/* Energy Indicator */}
          <div
            className="flex items-center gap-1 whitespace-nowrap sm:gap-1.5"
            aria-label={`Energy: ${energy} of ${energyMax}`}
          >
            <Zap
              className="h-3.5 w-3.5 shrink-0 text-[#C98109] sm:hidden"
              fill="#F4A51C"
              strokeWidth={1.8}
            />
            <span className="hidden text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#243B62]/70 lg:inline">
              Energy
            </span>
            <div className="flex items-center gap-[3px]" aria-hidden="true">
              {Array.from({ length: energyMax }).map((_, idx) => {
                const filled = idx < energy;
                return (
                  <span
                    key={idx}
                    className={`h-3 w-2 rounded-[1.5px] border transition-colors duration-150 sm:h-3.5 sm:w-2.5 ${
                      filled
                        ? 'border-[#4D6B3B] bg-[#71965B]'
                        : 'border-[#243B62]/30 bg-transparent'
                    }`}
                  />
                );
              })}
            </div>
            <span className="font-mono-tabular text-[11px] font-semibold text-[#243B62]/80 sm:hidden">
              {examReadiness}%
            </span>
          </div>
        </div>

        {/* Right: 3D Room Glance + Morning Note + Settings (44px touch targets) */}
        <div className="flex shrink-0 items-center gap-0.5">
          {view3dEnabled && onToggleRoomView && (
            <button
              type="button"
              onClick={onToggleRoomView}
              aria-label="Inspect 3D hostel desk"
              title="Inspect Room 203 in 3D"
              className="kal-focus flex h-11 w-10 items-center justify-center rounded-[4px] border border-transparent text-[#243B62]/85 transition-colors hover:border-[#243B62]/22 hover:bg-[#243B62]/8 hover:text-[#243B62] sm:w-11 cursor-pointer"
            >
              <Box className="h-[18px] w-[18px]" strokeWidth={1.9} />
            </button>
          )}

          <button
            type="button"
            onClick={onOpenNote}
            aria-label="Open today’s story note"
            title="Today’s morning note"
            className="kal-focus flex h-11 w-10 items-center justify-center rounded-[4px] border border-transparent text-[#243B62]/85 transition-colors hover:border-[#243B62]/22 hover:bg-[#243B62]/8 hover:text-[#243B62] sm:w-11 cursor-pointer"
          >
            <BookOpenText className="h-[18px] w-[18px]" strokeWidth={1.9} />
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open desk settings"
            className="kal-focus flex h-11 w-10 items-center justify-center rounded-[4px] border border-transparent text-[#243B62]/85 transition-colors hover:border-[#243B62]/22 hover:bg-[#243B62]/8 hover:text-[#243B62] sm:w-11 cursor-pointer"
          >
            <Settings className="h-[18px] w-[18px]" strokeWidth={1.9} />
          </button>
        </div>
      </div>
    </header>
  );
};
