import React from 'react';
import { TaskColorKey, TaskPiece } from '../types/game';

interface TaskBlockProps {
  task: TaskPiece;
  selected?: boolean;
  placed?: boolean;
  deferred?: boolean;
  refused?: boolean;
  disabled?: boolean;
  disabledReason?: string;
  rotationDeg?: number;
  onClick?: () => void;
}

export const COLOR_STYLES: Record<
  TaskColorKey,
  {
    bg: string;
    border: string;
    text: string;
    subtext: string;
    dash: string;
    chipBg: string;
    shadowColor: string;
    ghostBg: string;
    ghostBorder: string;
  }
> = {
  coral: {
    bg: '#E65B62',
    border: '#A8383E',
    text: '#FFF8F2',
    subtext: 'rgba(255, 248, 242, 0.92)',
    dash: 'rgba(255, 248, 242, 0.48)',
    chipBg: '#C8474E',
    shadowColor: 'rgba(138, 39, 45, 0.46)',
    ghostBg: 'rgba(230, 91, 98, 0.28)',
    ghostBorder: '#C8474E',
  },
  marigold: {
    bg: '#F4A51C',
    border: '#B87408',
    text: '#1B2B46',
    subtext: 'rgba(27, 43, 70, 0.88)',
    dash: 'rgba(27, 43, 70, 0.34)',
    chipBg: '#DF920E',
    shadowColor: 'rgba(148, 92, 6, 0.44)',
    ghostBg: 'rgba(244, 165, 28, 0.32)',
    ghostBorder: '#B87408',
  },
  purple: {
    bg: '#7655A5',
    border: '#4D3373',
    text: '#FAF3EA',
    subtext: 'rgba(250, 243, 234, 0.92)',
    dash: 'rgba(250, 243, 234, 0.44)',
    chipBg: '#624390',
    shadowColor: 'rgba(58, 36, 92, 0.48)',
    ghostBg: 'rgba(118, 85, 165, 0.28)',
    ghostBorder: '#563A80',
  },
  green: {
    bg: '#71965B',
    border: '#4D6B3B',
    text: '#FAF5EC',
    subtext: 'rgba(250, 245, 236, 0.92)',
    dash: 'rgba(250, 245, 236, 0.46)',
    chipBg: '#5C7E48',
    shadowColor: 'rgba(60, 86, 44, 0.44)',
    ghostBg: 'rgba(113, 150, 91, 0.28)',
    ghostBorder: '#4D6B3B',
  },
  ink: {
    bg: '#243B62',
    border: '#172742',
    text: '#FAF1DF',
    subtext: 'rgba(250, 241, 223, 0.9)',
    dash: 'rgba(250, 241, 223, 0.38)',
    chipBg: '#1D3050',
    shadowColor: 'rgba(20, 32, 54, 0.48)',
    ghostBg: 'rgba(36, 59, 98, 0.24)',
    ghostBorder: '#243B62',
  },
};

export const TaskShapeMini: React.FC<{
  task: TaskPiece;
  cellPx?: number;
}> = ({ task, cellPx = 13 }) => {
  const maxRow = Math.max(...task.shape.map((c) => c.row)) + 1;
  const maxCol = Math.max(...task.shape.map((c) => c.col)) + 1;
  const palette = COLOR_STYLES[task.colorKey];

  const occupied = new Set(task.shape.map((c) => `${c.row},${c.col}`));

  return (
    <div
      aria-hidden="true"
      className="grid shrink-0"
      style={{
        gridTemplateColumns: `repeat(${maxCol}, ${cellPx}px)`,
        gridTemplateRows: `repeat(${maxRow}, ${cellPx}px)`,
        gap: '2px',
      }}
    >
      {Array.from({ length: maxRow * maxCol }).map((_, idx) => {
        const r = Math.floor(idx / maxCol);
        const c = idx % maxCol;
        const active = occupied.has(`${r},${c}`);
        return (
          <div
            key={idx}
            className="rounded-[2px]"
            style={
              active
                ? {
                    backgroundColor: palette.chipBg,
                    border: `1px solid ${palette.dash}`,
                    boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.22)',
                  }
                : { backgroundColor: 'transparent' }
            }
          />
        );
      })}
    </div>
  );
};

export const TaskBlock: React.FC<TaskBlockProps> = ({
  task,
  selected = false,
  placed = false,
  deferred = false,
  refused = false,
  disabled = false,
  disabledReason = 'Over budget',
  rotationDeg = 0,
  onClick,
}) => {
  const palette = COLOR_STYLES[task.colorKey];
  const isMuted = placed || deferred || refused;
  const readinessBoost = task.effects?.readiness ?? 0;

  return (
    <button
      type="button"
      onClick={onClick}
      data-selected={selected ? 'true' : 'false'}
      data-disabled={disabled && !isMuted ? 'true' : 'false'}
      aria-pressed={selected}
      className={`kal-task-card kal-block-grain kal-focus relative flex min-h-[52px] w-full items-center justify-between gap-2 overflow-visible rounded-[4px] border px-3 py-2 text-left cursor-pointer ${
        isMuted ? 'opacity-65 saturate-[0.65]' : 'opacity-100'
      }`}
      style={{
        backgroundColor: palette.bg,
        borderColor: selected ? '#FAF1DF' : palette.border,
        color: palette.text,
        transform: selected ? 'translateY(-4px) scale(1.02) rotate(0deg)' : `rotate(${rotationDeg}deg)`,
        ['--kal-hover-rot' as string]: `${rotationDeg * -0.4}deg`,
        boxShadow: selected
          ? `0 0 0 2.5px #243B62, inset 0 1px 0 rgba(255,255,255,0.34), 0 5px 0 ${palette.shadowColor}, 0 16px 22px -8px rgba(20, 11, 5, 0.52)`
          : placed
          ? `inset 0 1px 0 rgba(255,255,255,0.18), 0 1.5px 0 ${palette.shadowColor}, 0 4px 8px -3px rgba(20, 11, 5, 0.28)`
          : `inset 0 1px 0 rgba(255,255,255,0.28), 0 3px 0 ${palette.shadowColor}, 0 8px 12px -5px rgba(20, 11, 5, 0.36)`,
      }}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-[3px] rounded-[2px] border border-dashed"
        style={{ borderColor: palette.dash }}
      />

      {(task.returnedFromKal || task.isUrgent) && !isMuted && (
        <span
          aria-hidden="true"
          className="absolute -left-1.5 -top-1.5 z-20 h-3 w-3 rounded-full border border-[#5A181C] bg-[#E65B62]"
          style={{
            boxShadow: '0 2px 4px rgba(18, 10, 4, 0.48), inset 0 1px 0 rgba(255,255,255,0.5)',
          }}
        />
      )}

      <div className="relative z-10 min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <span className="truncate text-[13px] font-bold tracking-[0.05em]">
            {task.title}
          </span>
          <span
            className="font-mono-tabular shrink-0 text-[12px] font-semibold whitespace-nowrap"
            style={{ color: palette.text }}
          >
            {task.costLabel}
          </span>
        </div>

        <div
          className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] font-medium leading-tight"
          style={{ color: palette.subtext }}
        >
          <span>{task.cellsLabel}</span>
          {!isMuted && (
            <>
              <span aria-hidden="true">·</span>
              <span>{task.energyCost}E</span>
            </>
          )}
          {readinessBoost > 0 && !isMuted && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-semibold">+{readinessBoost}%</span>
            </>
          )}
          {task.returnedFromKal && task.grownFromCells && task.cellCount > task.grownFromCells && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-semibold underline decoration-dotted underline-offset-2">
                Grew +{task.cellCount - task.grownFromCells}
              </span>
            </>
          )}
          {placed && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-semibold">Placed</span>
            </>
          )}
          {deferred && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-semibold">Sent to Kal</span>
            </>
          )}
          {refused && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-semibold line-through">Refused</span>
            </>
          )}
          {disabled && !isMuted && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-semibold">{disabledReason}</span>
            </>
          )}
        </div>
      </div>

      <div className="relative z-10 flex items-center justify-center rounded-[3px] bg-black/10 p-1">
        <TaskShapeMini task={task} cellPx={task.cellCount >= 3 ? 10 : 12} />
      </div>
    </button>
  );
};
