import React from 'react';
import { PhoneStatus, TaskPiece } from '../types/game';
import { getStudyEfficiencyMultiplier } from '../data/difficultyData';
import { inferTaskCategory } from '../data/prototypeData';
import { TaskBlock } from './TaskBlock';

interface TaskTrayProps {
  tasks: TaskPiece[];
  selectedTaskId: string | null;
  remainingMoney: number;
  remainingEnergy: number;
  raviTrust: number;
  meeraTrust: number;
  phoneStatus: PhoneStatus;
  hungry?: boolean;
  printed?: boolean;
  placedTaskIds: Set<string>;
  deferredTaskIds: Set<string>;
  refusedTaskIds: Set<string>;
  onSelectTask: (taskId: string) => void;
}

const ROTATIONS = [-0.7, 0.6, -0.4, 0.5];

function standingWord(trust: number): string {
  if (trust >= 2) return 'Close';
  if (trust >= 1) return 'Warm';
  if (trust <= -1) return 'Strained';
  return 'Okay';
}

export const TaskTray: React.FC<TaskTrayProps> = ({
  tasks,
  selectedTaskId,
  remainingMoney,
  remainingEnergy,
  raviTrust,
  meeraTrust,
  phoneStatus,
  hungry = false,
  printed = false,
  placedTaskIds,
  deferredTaskIds,
  refusedTaskIds,
  onSelectTask,
}) => {
  const selectedTask = selectedTaskId
    ? tasks.find((t) => t.id === selectedTaskId) ?? null
    : null;
  const effInfo = selectedTask
    ? getStudyEfficiencyMultiplier({
        energyBefore: remainingEnergy,
        hungry,
        printed,
        isStudy: inferTaskCategory(selectedTask) === 'study',
      })
    : null;

  return (
    <section
      aria-label="Available Tasks"
      className="kal-paper-surface kal-paper-grain relative rounded-[6px] border border-[#795B43]/38 p-3.5 sm:p-4"
      style={{
        boxShadow: 'var(--shadow-paper-slip)',
      }}
    >
      {/* Tray header + quiet live relationship standing */}
      <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-2 border-b border-[#243B62]/20 pb-2">
        <h2 className="font-display text-[17px] font-semibold leading-none text-[#243B62]">
          Today’s Tasks
        </h2>
        <div className="flex items-center gap-2 font-mono-tabular text-[10.5px] font-medium text-[#243B62]/72">
          <span>Ravi: {standingWord(raviTrust)}</span>
          <span aria-hidden="true">·</span>
          <span>Meera: {standingWord(meeraTrust)}</span>
          {phoneStatus === 'broken' && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[#C93D45]">Phone off</span>
            </>
          )}
        </div>
      </div>

      {/* Paper-cutout task stack */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1 lg:gap-2.5">
        {tasks.map((task, idx) => {
          const isPlaced = placedTaskIds.has(task.id);
          const isDeferred = deferredTaskIds.has(task.id);
          const isRefused = refusedTaskIds.has(task.id);
          const isOverBudget = !isPlaced && task.costValue > remainingMoney;
          const isOutOfEnergy = !isPlaced && !isOverBudget && task.energyCost > remainingEnergy;

          return (
            <TaskBlock
              key={task.id}
              task={task}
              selected={selectedTaskId === task.id}
              placed={isPlaced}
              deferred={isDeferred}
              refused={isRefused}
              disabled={isOverBudget || isOutOfEnergy}
              disabledReason={isOverBudget ? 'Over budget' : isOutOfEnergy ? 'No energy' : undefined}
              rotationDeg={ROTATIONS[idx % ROTATIONS.length]}
              onClick={() => onSelectTask(task.id)}
            />
          );
        })}
      </div>

      {/* Selected task plain-language consequence slip */}
      {selectedTask ? (
        <div className="mt-3 rounded-[4px] border border-dashed border-[#243B62]/26 bg-[#FFF9ED]/82 p-2.5 text-[11.5px] leading-snug text-[#243B62]/88">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-[#243B62]/16 pb-1 font-mono-tabular text-[10.5px] font-semibold text-[#243B62]/75">
            <span>
              {selectedTask.cellCount} {selectedTask.cellCount === 1 ? 'cell' : 'cells'} ·{' '}
              {selectedTask.energyCost} energy
              {selectedTask.dueDay ? ` · due D0${selectedTask.dueDay}` : ''}
            </span>
            <span>{selectedTask.costLabel}</span>
          </div>
          {effInfo && effInfo.reasonTags.length > 0 && (
            <p className="mb-1 font-mono-tabular text-[10px] font-semibold text-[#B8323A]">
              Efficiency: {Math.round(effInfo.multiplier * 100)}% ({effInfo.reasonTags.join(', ')})
            </p>
          )}
          <p className="font-medium text-[#243B62]">
            {selectedTask.whyMatters ?? selectedTask.note}
          </p>
          <div className="mt-1.5 space-y-0.5 text-[11px]">
            {selectedTask.onCompleteText && (
              <p>
                <strong className="text-[#51703E]">Place:</strong> {selectedTask.onCompleteText}
              </p>
            )}
            {selectedTask.onDeferText && (
              <p>
                <strong className="text-[#C93D45]">Push:</strong> {selectedTask.onDeferText}
              </p>
            )}
            {selectedTask.onRefuseText && (
              <p>
                <strong className="text-[#243B62]/75">Refuse:</strong> {selectedTask.onRefuseText}
              </p>
            )}
          </div>
        </div>
      ) : (
        <p className="mt-2.5 text-[11.5px] leading-snug text-[#243B62]/74">
          Tap a cutout to inspect its time, energy, and what pushing it to Kal costs.
        </p>
      )}
    </section>
  );
};
