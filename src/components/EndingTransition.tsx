import React, { useEffect } from 'react';
import { DayRecord, ConsequenceLink } from '../types/game';
import { BrassPin } from './DeskProps';

interface EndingTransitionProps {
  dayRecords: DayRecord[];
  consequenceLinks: ConsequenceLink[];
  onComplete: () => void;
}

const SPREAD_OFFSETS = [
  { x: '-270px', y: '18px', rot: '-10deg' },
  { x: '-180px', y: '-12px', rot: '-6deg' },
  { x: '-90px', y: '12px', rot: '-3deg' },
  { x: '0px', y: '-16px', rot: '0.5deg' },
  { x: '90px', y: '10px', rot: '3.5deg' },
  { x: '180px', y: '-10px', rot: '6.5deg' },
  { x: '270px', y: '16px', rot: '10deg' },
];

export const EndingTransition: React.FC<EndingTransitionProps> = ({
  dayRecords,
  consequenceLinks,
  onComplete,
}) => {
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const duration = prefersReduced ? 450 : 2150;
    const timer = window.setTimeout(onComplete, duration);
    return () => window.clearTimeout(timer);
  }, [onComplete]);

  const sorted = [...dayRecords].sort((a, b) => a.day - b.day);
  const pages = Array.from({ length: 7 }).map((_, idx) => sorted.find((r) => r.day === idx + 1));

  return (
    <div
      role="status"
      aria-live="polite"
      className="relative flex min-h-screen min-h-[100dvh] w-full flex-col items-center justify-center overflow-hidden px-4 py-10"
    >
      {/* Golden afternoon warmth wash */}
      <div aria-hidden="true" className="kal-ending-warmth pointer-events-none fixed inset-0 z-0" />

      <div className="relative z-10 flex w-full max-w-[780px] flex-col items-center">
        <p className="font-mono-tabular mb-8 text-xs font-semibold uppercase tracking-[0.16em] text-[#F4D8AE]/90">
          Closing Day 07 · Gathering your week
        </p>

        {/* Desktop: 7 miniature notebook pages fan smoothly across the desk with red threads */}
        <div className="relative hidden h-[210px] w-full items-center justify-center sm:flex">
          {/* Curved red consequence threads drawing across the fan */}
          <svg
            aria-hidden="true"
            viewBox="0 0 700 200"
            className="pointer-events-none absolute inset-0 z-20 h-full w-full overflow-visible"
          >
            {consequenceLinks.slice(0, 6).map((link, idx) => {
              const x1 = 80 + (link.fromDay - 1) * 90;
              const x2 = 80 + (link.toDay - 1) * 90;
              const y1 = 100 + (idx % 2 === 0 ? -12 : 10);
              const midX = (x1 + x2) / 2;
              const midY = y1 + 48 + idx * 7;
              return (
                <path
                  key={link.id}
                  pathLength={1}
                  d={`M ${x1} ${y1} Q ${midX} ${midY} ${x2} ${y1}`}
                  fill="none"
                  stroke="#D03E46"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  className="kal-thread-draw"
                  style={{ animationDelay: `${620 + idx * 140}ms` }}
                />
              );
            })}
          </svg>

          {pages.map((rec, idx) => {
            const offset = SPREAD_OFFSETS[idx];
            return (
              <div
                key={idx}
                className="kal-spread-page kal-paper-surface kal-paper-grain absolute flex h-[132px] w-[96px] flex-col justify-between rounded-[4px] border border-[#795B43]/40 p-2.5"
                style={{
                  ['--spread-x' as string]: offset.x,
                  ['--spread-y' as string]: offset.y,
                  ['--spread-rot' as string]: offset.rot,
                  animationDelay: `${180 + idx * 85}ms`,
                  boxShadow: 'var(--shadow-paper-slip)',
                  zIndex: idx + 1,
                }}
              >
                <BrassPin
                  color={rec && rec.deferredTasks.length > 0 ? 'coral' : 'brass'}
                  className="absolute -top-1.5 left-1/2 -translate-x-1/2 scale-75"
                />
                <div className="flex items-baseline justify-between border-b border-[#243B62]/18 pb-1">
                  <span className="font-mono-tabular text-[10px] font-semibold text-[#243B62]">
                    D0{idx + 1}
                  </span>
                  <span className="font-mono-tabular text-[9px] text-[#243B62]/65">
                    ₹{rec ? rec.endBudget : '—'}
                  </span>
                </div>
                <div className="space-y-1">
                  <div className="h-1.5 w-full rounded-[1px] bg-[#243B62]/14" />
                  <div className="h-1.5 w-4/5 rounded-[1px] bg-[#243B62]/10" />
                  <div
                    className={`h-1.5 w-2/3 rounded-[1px] ${
                      rec && rec.deferredTasks.length > 0
                        ? 'bg-[#E65B62]/55'
                        : rec && rec.completedTasks.length > 0
                        ? 'bg-[#71965B]/55'
                        : 'bg-[#243B62]/12'
                    }`}
                  />
                </div>
                <span className="font-display text-[10px] italic text-[#243B62]/65">
                  {rec ? `${rec.completedTasks.length} done` : 'Quiet'}
                </span>
              </div>
            );
          })}
        </div>

        {/* Mobile compact 7-dot ribbon fan */}
        <div className="flex flex-wrap items-center justify-center gap-2 sm:hidden">
          {pages.map((rec, idx) => (
            <div
              key={idx}
              className="kal-spread-page kal-paper-surface flex h-14 w-12 flex-col items-center justify-center rounded-[4px] border border-[#795B43]/38"
              style={{
                animationDelay: `${120 + idx * 70}ms`,
                boxShadow: 'var(--shadow-paper-slip)',
              }}
            >
              <span className="font-mono-tabular text-[10px] font-semibold text-[#243B62]">
                D{idx + 1}
              </span>
              <span
                className={`mt-1 h-2 w-2 rounded-full ${
                  rec && rec.deferredTasks.length > 0
                    ? 'bg-[#E65B62]'
                    : rec && rec.completedTasks.length > 0
                    ? 'bg-[#71965B]'
                    : 'bg-[#A5A29A]'
                }`}
              />
            </div>
          ))}
        </div>

        <p className="font-display mt-8 text-center text-lg italic text-[#FAF1DF]/92">
          “Kal was yesterday. Kal is tomorrow.”
        </p>

        <button
          type="button"
          onClick={onComplete}
          className="kal-focus mt-6 min-h-[40px] px-4 py-2 text-xs font-semibold tracking-[0.1em] text-[#F4D8AE]/85 underline decoration-[#F4D8AE]/40 underline-offset-4 transition-colors hover:text-white cursor-pointer"
        >
          SKIP →
        </button>
      </div>
    </div>
  );
};
