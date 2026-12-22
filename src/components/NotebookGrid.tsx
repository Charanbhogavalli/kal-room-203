import React, { useMemo, useState } from 'react';
import { FixedBlock, PlacedTask, TaskPiece, TaskRotation } from '../types/game';
import { ExtraBlockedCell, GRID_SIZE } from '../data/prototypeData';
import { rotateShape } from '../data/difficultyData';
import { COLOR_STYLES } from './TaskBlock';

interface NotebookGridProps {
  fixedBlock: FixedBlock;
  extraBlockedCells?: ExtraBlockedCell[];
  tasks: TaskPiece[];
  placedTasks: PlacedTask[];
  selectedTaskId: string | null;
  selectedRotation?: TaskRotation;
  lastPlacedTaskId?: string | null;
  invalidShakeCells?: Set<string>;
  invalidShakeTick?: number;
  onCellClick: (row: number, col: number) => void;
  onRemovePlaced: (taskId: string) => void;
}

export const NotebookGrid: React.FC<NotebookGridProps> = ({
  fixedBlock,
  extraBlockedCells = [],
  tasks,
  placedTasks,
  selectedTaskId,
  selectedRotation = 0,
  lastPlacedTaskId = null,
  invalidShakeCells,
  invalidShakeTick = 0,
  onCellClick,
  onRemovePlaced,
}) => {
  const [hoverCell, setHoverCell] = useState<{ row: number; col: number } | null>(null);

  const taskMap = useMemo(() => {
    const m = new Map<string, TaskPiece>();
    tasks.forEach((t) => m.set(t.id, t));
    return m;
  }, [tasks]);

  const extraMap = useMemo(() => {
    const m = new Map<string, ExtraBlockedCell>();
    extraBlockedCells.forEach((c) => m.set(`${c.row},${c.col}`, c));
    return m;
  }, [extraBlockedCells]);

  const placedCellLookup = useMemo(() => {
    const map = new Map<
      string,
      { task: TaskPiece; anchorRow: number; anchorCol: number; isLabel: boolean }
    >();
    placedTasks.forEach((p) => {
      const t = taskMap.get(p.taskId);
      if (!t) return;
      const shape = rotateShape(t.shape, p.rotation ?? 0);
      shape.forEach((offset, idx) => {
        map.set(`${p.anchorRow + offset.row},${p.anchorCol + offset.col}`, {
          task: t,
          anchorRow: p.anchorRow,
          anchorCol: p.anchorCol,
          isLabel: idx === 0,
        });
      });
    });
    return map;
  }, [placedTasks, taskMap]);

  const selectedTask = selectedTaskId ? taskMap.get(selectedTaskId) ?? null : null;
  const selectedShape = useMemo(
    () => (selectedTask ? rotateShape(selectedTask.shape, selectedRotation) : []),
    [selectedTask, selectedRotation]
  );
  const selectedPalette = selectedTask ? COLOR_STYLES[selectedTask.colorKey] : null;

  const hoverStatus = useMemo(() => {
    if (!hoverCell || !selectedTask) return { cells: new Set<string>(), valid: false };
    const occupiedByOther = new Set<string>();
    placedTasks.forEach((p) => {
      if (p.taskId === selectedTask.id) return;
      const t = taskMap.get(p.taskId);
      if (!t) return;
      rotateShape(t.shape, p.rotation ?? 0).forEach((offset) => {
        occupiedByOther.add(`${p.anchorRow + offset.row},${p.anchorCol + offset.col}`);
      });
    });

    const valid = selectedShape.every((offset) => {
      const r = hoverCell.row + offset.row;
      const c = hoverCell.col + offset.col;
      if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE) return false;
      const inFixed =
        r >= fixedBlock.row &&
        r < fixedBlock.row + fixedBlock.rowSpan &&
        c >= fixedBlock.col &&
        c < fixedBlock.col + fixedBlock.colSpan;
      if (inFixed) return false;
      if (extraMap.has(`${r},${c}`)) return false;
      if (occupiedByOther.has(`${r},${c}`)) return false;
      return true;
    });

    const cells = new Set<string>();
    selectedShape.forEach((offset) => {
      const r = hoverCell.row + offset.row;
      const c = hoverCell.col + offset.col;
      if (r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE) {
        cells.add(`${r},${c}`);
      }
    });
    return { cells, valid };
  }, [hoverCell, selectedTask, selectedShape, placedTasks, taskMap, fixedBlock, extraMap]);

  const isInFixedBlock = (row: number, col: number) =>
    row >= fixedBlock.row &&
    row < fixedBlock.row + fixedBlock.rowSpan &&
    col >= fixedBlock.col &&
    col < fixedBlock.col + fixedBlock.colSpan;

  return (
    <div
      className="kal-grid-wrapper relative"
      onMouseLeave={() => setHoverCell(null)}
      role="grid"
      aria-label="4 by 4 daily time grid"
    >
      {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, idx) => {
        const row = Math.floor(idx / GRID_SIZE);
        const col = idx % GRID_SIZE;
        const key = `${row},${col}`;

        if (isInFixedBlock(row, col)) return null;

        const extraBlock = extraMap.get(key);
        if (extraBlock) {
          return (
            <div
              key={key}
              role="gridcell"
              aria-label={`${extraBlock.label}, blocked slot`}
              className="kal-class-hatch relative flex min-h-[44px] flex-col items-center justify-center rounded-[4px] border border-[#243B62]/42 px-1 text-center select-none"
              style={{
                gridRow: row + 1,
                gridColumn: col + 1,
                opacity: 0.9,
              }}
            >
              <span className="font-mono-tabular text-[9px] font-bold tracking-[0.06em] text-[#243B62]/75 sm:text-[10px]">
                {extraBlock.label}
              </span>
            </div>
          );
        }

        const placedInfo = placedCellLookup.get(key);
        const isHovered = hoverStatus.cells.has(key);
        const isShaking = invalidShakeCells?.has(key) ?? false;

        if (placedInfo) {
          const palette = COLOR_STYLES[placedInfo.task.colorKey];
          const isJustPlaced = lastPlacedTaskId === placedInfo.task.id;

          return (
            <button
              key={`${key}-${isJustPlaced ? 'new' : 'stay'}-${isShaking ? invalidShakeTick : 0}`}
              type="button"
              onClick={() => onRemovePlaced(placedInfo.task.id)}
              title={`Click to pick up ${placedInfo.task.title}`}
              className={`kal-block-grain kal-focus relative flex min-h-[44px] flex-col items-center justify-center rounded-[4px] border text-center transition-transform duration-150 hover:scale-[0.97] cursor-pointer ${
                isJustPlaced ? 'kal-snap-in' : ''
              } ${isShaking ? 'kal-invalid-shake' : ''}`}
              style={{
                gridRow: row + 1,
                gridColumn: col + 1,
                backgroundColor: palette.bg,
                borderColor: palette.border,
                color: palette.text,
                boxShadow: `inset 0 1px 0 rgba(255,255,255,0.28), 0 3px 0 ${palette.shadowColor}, 0 6px 10px -4px rgba(24,14,7,0.34)`,
              }}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-[3px] rounded-[2px] border border-dashed"
                style={{ borderColor: palette.dash }}
              />
              {placedInfo.isLabel ? (
                <>
                  <span className="relative z-10 text-[10px] font-bold tracking-[0.04em] sm:text-[11px]">
                    {placedInfo.task.title}
                  </span>
                  <span className="relative z-10 font-mono-tabular text-[9px] opacity-92 sm:text-[10px]">
                    {placedInfo.task.costLabel}
                  </span>
                </>
              ) : (
                <span className="relative z-10 h-1.5 w-1.5 rounded-full bg-current opacity-45" />
              )}
            </button>
          );
        }

        const ghostValid = isHovered && hoverStatus.valid && selectedPalette;
        const ghostInvalid = isHovered && !hoverStatus.valid;

        return (
          <button
            key={`${key}-${isShaking ? invalidShakeTick : 0}`}
            type="button"
            role="gridcell"
            aria-label={`Row ${row + 1}, column ${col + 1}, empty`}
            onMouseEnter={() => setHoverCell({ row, col })}
            onClick={() => onCellClick(row, col)}
            className={`kal-focus group relative flex min-h-[44px] items-center justify-center rounded-[4px] border transition-colors duration-150 cursor-pointer ${
              ghostInvalid
                ? 'kal-invalid-hatch border-[#C93D45]/80'
                : ghostValid
                ? 'border-dashed border-[1.75px]'
                : 'border-[#243B62]/24 bg-[#FFF8EB]/56 hover:border-[#243B62]/46 hover:bg-[#FFF8EB]/85'
            } ${isShaking ? 'kal-invalid-shake' : ''}`}
            style={{
              gridRow: row + 1,
              gridColumn: col + 1,
              backgroundColor: ghostValid ? selectedPalette.ghostBg : undefined,
              borderColor: ghostValid ? selectedPalette.ghostBorder : undefined,
              boxShadow: ghostValid
                ? 'inset 0 1px 0 rgba(255,255,255,0.4)'
                : 'inset 0 1px 2px rgba(36, 59, 98, 0.08)',
            }}
          >
            {!ghostValid && !ghostInvalid && (
              <>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1.5 top-1.5 h-1.5 w-1.5 border-l border-t border-[#243B62]/26"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-1.5 right-1.5 h-1.5 w-1.5 border-b border-r border-[#243B62]/26"
                />
              </>
            )}

            {ghostValid && hoverCell?.row === row && hoverCell?.col === col && selectedTask && (
              <span
                aria-hidden="true"
                className="font-mono-tabular text-[10px] font-bold tracking-[0.04em] opacity-90"
                style={{
                  color:
                    selectedTask.colorKey === 'marigold' ? '#1B2B46' : selectedPalette.ghostBorder,
                }}
              >
                {selectedTask.title}
              </span>
            )}
            {ghostInvalid && (
              <span aria-hidden="true" className="text-xs font-bold text-[#B83D44]">
                ×
              </span>
            )}
            {selectedTask && !isHovered && (
              <span
                aria-hidden="true"
                className="text-sm font-medium text-[#243B62] opacity-0 transition-opacity group-hover:opacity-45"
              >
                +
              </span>
            )}
          </button>
        );
      })}

      {/* Primary Fixed Block */}
      <div
        role="gridcell"
        aria-label={`${fixedBlock.title}: ${fixedBlock.subtitle}, fixed block`}
        className="kal-class-hatch relative flex flex-col items-center justify-center rounded-[5px] border-[1.75px] border-[#243B62]/58 p-2.5 text-center select-none"
        style={{
          gridRow: `${fixedBlock.row + 1} / span ${fixedBlock.rowSpan}`,
          gridColumn: `${fixedBlock.col + 1} / span ${fixedBlock.colSpan}`,
          boxShadow: 'inset 0 0 0 4px rgba(250, 241, 223, 0.58), 0 2px 6px rgba(36, 59, 98, 0.14)',
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-2 rounded-[3px] border border-dashed border-[#243B62]/32"
        />
        <span className="font-mono-tabular relative z-10 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#243B62]/68">
          Fixed
        </span>
        <span className="font-display relative z-10 mt-0.5 text-2xl font-bold tracking-[0.04em] text-[#243B62] sm:text-3xl">
          {fixedBlock.title}
        </span>
        <span className="relative z-10 mt-1 text-[11px] font-medium text-[#243B62]/78 sm:text-xs">
          {fixedBlock.subtitle}
        </span>
      </div>
    </div>
  );
};
