import React from 'react';
import { FixedBlock, PlacedTask, TaskPiece, TaskRotation } from '../types/game';
import { COL_SLOT_LABELS, DAY_NAMES, ExtraBlockedCell, ROW_TIME_LABELS } from '../data/prototypeData';
import { NotebookGrid } from './NotebookGrid';
import { BrassPin } from './DeskProps';

interface NotebookProps {
  day: number;
  fixedBlock: FixedBlock;
  extraBlockedCells?: ExtraBlockedCell[];
  targetReadiness?: number;
  tasks: TaskPiece[];
  placedTasks: PlacedTask[];
  selectedTaskId: string | null;
  selectedRotation?: TaskRotation;
  lastPlacedTaskId?: string | null;
  invalidShakeCells?: Set<string>;
  invalidShakeTick?: number;
  turningPage?: boolean;
  turningFromDay?: number | null;
  onCellClick: (row: number, col: number) => void;
  onRemovePlaced: (taskId: string) => void;
}

const SPIRAL_RINGS = 11;

export const Notebook: React.FC<NotebookProps> = ({
  day,
  fixedBlock,
  extraBlockedCells = [],
  targetReadiness = 72,
  tasks,
  placedTasks,
  selectedTaskId,
  selectedRotation = 0,
  lastPlacedTaskId,
  invalidShakeCells,
  invalidShakeTick,
  turningPage = false,
  turningFromDay = null,
  onCellClick,
  onRemovePlaced,
}) => {
  const paddedDay = String(day).padStart(2, '0');
  const dayName = DAY_NAMES[(day - 1) % DAY_NAMES.length] ?? 'Monday';
  const openSlots =
    16 -
    fixedBlock.rowSpan * fixedBlock.colSpan -
    extraBlockedCells.length -
    placedTasks.reduce((sum, p) => {
      const t = tasks.find((x) => x.id === p.taskId);
      return sum + (t ? t.cellCount : 0);
    }, 0);

  return (
    <div className="kal-page-stage relative w-full">
      {/* Subtle stacked paper thickness edge underneath */}
      <div
        aria-hidden="true"
        className="absolute -bottom-1.5 -right-1.5 left-4 top-2 rounded-r-[12px] border border-[#795B43]/32 bg-[#EDD8B5]"
        style={{ zIndex: 0 }}
      />

      {/* Spiral wire rings */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-[14px] bottom-6 top-6 z-30 flex flex-col justify-between sm:-left-[16px] sm:bottom-7 sm:top-7"
      >
        {Array.from({ length: SPIRAL_RINGS }).map((_, idx) => (
          <div key={idx} className="flex h-[8px] items-center sm:h-[10px]">
            <div className="kal-spiral-ring !h-[7px] !w-[36px] sm:!h-[8px] sm:!w-[49px]" />
          </div>
        ))}
      </div>

      {/* Right-edge coral pin anchor for red thread to Tomorrow */}
      <BrassPin
        color="coral"
        className="absolute -right-1.5 top-[42%] z-30 hidden lg:inline-block"
      />
      <BrassPin
        color="coral"
        className="absolute -bottom-1.5 left-1/2 z-30 -translate-x-1/2 lg:hidden"
      />

      {/* Main cream notebook body */}
      <div className="kal-notebook-shell kal-paper-surface kal-paper-grain relative z-10 flex overflow-hidden">
        {/* Spine binding */}
        <div className="kal-notebook-spine relative w-4 shrink-0 sm:w-6">
          <div
            aria-hidden="true"
            className="absolute inset-y-4 right-1 border-r border-dashed border-[#F4D8AE]/28"
          />
        </div>

        {/* Ruled inner page */}
        <div
          key={`page-${day}`}
          className={`kal-ruled-page relative flex-1 px-3.5 pb-4 pt-3.5 sm:px-7 sm:pb-5 sm:pt-4 ${
            turningPage ? 'kal-page-reveal' : ''
          }`}
        >
          {/* Punched spiral holes along left paper edge */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-6 left-1.5 top-6 flex flex-col justify-between sm:bottom-7 sm:left-2.5 sm:top-7"
          >
            {Array.from({ length: SPIRAL_RINGS }).map((_, idx) => (
              <div key={idx} className="kal-spiral-hole !h-[8px] !w-[8px] sm:!h-[10px] sm:!w-[10px]" />
            ))}
          </div>

          {/* Page Header */}
          <div className="ml-4 flex flex-wrap items-baseline justify-between gap-2 border-b border-[#243B62]/24 pb-2 sm:ml-6">
            <h1 className="font-display text-xl font-bold leading-none text-[#243B62] sm:text-[1.6rem]">
              Day {paddedDay}
              <span className="ml-2 font-display text-[15px] font-normal italic text-[#243B62]/72 sm:text-base">
                {dayName}
              </span>
            </h1>

            <div className="flex items-center gap-2 font-mono-tabular text-[11px] font-semibold text-[#243B62]/76 sm:text-xs">
              <span>{openSlots} open cells</span>
              <span aria-hidden="true">·</span>
              <span>4×4 Grid</span>
            </div>
          </div>

          {/* Column numeral headers */}
          <div className="ml-4 mt-2.5 grid grid-cols-[34px_1fr] items-end gap-2 sm:ml-6 sm:mt-3 sm:grid-cols-[44px_1fr] sm:gap-2.5">
            <div />
            <div className="grid grid-cols-4 gap-[6px] text-center font-mono-tabular text-[10px] font-semibold tracking-[0.06em] text-[#243B62]/55 sm:gap-[7px] sm:text-[11px]">
              {COL_SLOT_LABELS.map((lbl) => (
                <span key={lbl}>{lbl}</span>
              ))}
            </div>
          </div>

          {/* Row time labels + 4x4 Grid */}
          <div className="ml-4 mt-1 grid grid-cols-[34px_1fr] items-stretch gap-2 sm:ml-6 sm:grid-cols-[44px_1fr] sm:gap-2.5">
            <div className="grid grid-rows-4 gap-[6px] py-1 text-right font-mono-tabular text-[9.5px] font-semibold text-[#243B62]/62 sm:gap-[7px] sm:text-[10.5px]">
              {ROW_TIME_LABELS.map((time) => (
                <div key={time} className="flex items-center justify-end pr-0.5 leading-tight">
                  {time}
                </div>
              ))}
            </div>

            <NotebookGrid
              fixedBlock={fixedBlock}
              extraBlockedCells={extraBlockedCells}
              tasks={tasks}
              placedTasks={placedTasks}
              selectedTaskId={selectedTaskId}
              selectedRotation={selectedRotation}
              lastPlacedTaskId={lastPlacedTaskId}
              invalidShakeCells={invalidShakeCells}
              invalidShakeTick={invalidShakeTick}
              onCellClick={onCellClick}
              onRemovePlaced={onRemovePlaced}
            />
          </div>

          {/* Quiet page footnote */}
          <div className="ml-4 mt-2.5 flex items-center justify-between gap-2 text-[11px] text-[#243B62]/66 sm:ml-6 sm:mt-3">
            <span className="font-display italic">
              Goal: {targetReadiness}% prep, fee stamped &amp; rent paid
            </span>
            <span className="font-mono-tabular hidden sm:inline">
              R to rotate · tap to lift
            </span>
          </div>
        </div>

        {/* 3D Turning Page Sheet Overlay */}
        {turningPage && turningFromDay !== null && (
          <div
            aria-hidden="true"
            className="kal-page-turn-sheet kal-paper-surface kal-paper-grain pointer-events-none absolute inset-y-0 left-4 right-0 z-40 flex flex-col items-center justify-center rounded-r-[12px] border-l border-[#795B43]/30 sm:left-6"
            style={{
              background:
                'linear-gradient(90deg, #e5c696 0%, #faf1df 18%, #f6e4c6 82%, #dfc090 100%)',
              boxShadow: '-12px 0 28px rgba(24, 14, 7, 0.35)',
            }}
          >
            <span className="font-mono-tabular text-xs font-semibold uppercase tracking-[0.14em] text-[#243B62]/55">
              Turning Page
            </span>
            <span className="font-display mt-1 text-3xl font-bold text-[#243B62]/75">
              Day {String(turningFromDay).padStart(2, '0')}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
