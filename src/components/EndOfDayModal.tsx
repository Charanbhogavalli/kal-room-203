import React from 'react';
import { ArrowRight, X } from 'lucide-react';
import { DaySummaryData } from '../types/game';
import { CHARACTER_META } from '../data/storyData';
import { CharacterPortrait } from './CharacterPortrait';
import { BrassPin } from './DeskProps';
import { TaskShapeMini } from './TaskBlock';

interface EndOfDayModalProps {
  summary: DaySummaryData | null;
  onCancel: () => void;
  onConfirmTurnPage: () => void;
}

export const EndOfDayModal: React.FC<EndOfDayModalProps> = ({
  summary,
  onCancel,
  onConfirmTurnPage,
}) => {
  if (!summary) return null;

  const paddedDay = String(summary.day).padStart(2, '0');
  const paddedNext = String(summary.nextDay).padStart(2, '0');
  const speaker = CHARACTER_META[summary.affectedSpeaker];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="end-day-title"
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#180E07]/72 px-4 py-5"
      onClick={onCancel}
    >
      <div
        className="kal-paper-surface kal-paper-grain relative max-h-[90dvh] w-full max-w-[490px] overflow-y-auto rounded-[6px] border border-[#795B43]/44 p-5 sm:p-6"
        style={{
          boxShadow: '0 26px 56px -12px rgba(10, 5, 2, 0.68)',
          transform: 'rotate(-0.35deg)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <BrassPin color="coral" className="absolute -top-1.5 left-1/2 -translate-x-1/2" />

        {/* Header */}
        <div className="flex items-start justify-between border-b border-[#243B62]/20 pb-2.5">
          <div>
            <p className="font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.08em] text-[#C93D45]">
              Nightfall · Page {paddedDay}
            </p>
            <h2
              id="end-day-title"
              className="font-display mt-0.5 text-2xl font-bold text-[#243B62]"
            >
              Day {paddedDay} summary
            </h2>
          </div>

          <button
            type="button"
            onClick={onCancel}
            aria-label="Close summary"
            className="kal-focus -mr-1 -mt-1 flex h-10 w-10 items-center justify-center rounded-[4px] text-[#243B62]/70 hover:bg-[#243B62]/10 hover:text-[#243B62] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Character emotional reaction */}
        <div className="mt-3.5 flex items-start gap-3 rounded-[4px] border border-[#243B62]/16 bg-[#FFF9ED]/72 p-3">
          <CharacterPortrait character={summary.affectedSpeaker} size={42} />
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-[#243B62]">
              {speaker.name}
            </p>
            <p className="font-display mt-0.5 text-[14px] italic leading-snug text-[#243B62]/88">
              {summary.affectedLine}
            </p>
          </div>
        </div>

        {/* Accomplished & Sacrificed Ledger */}
        <div className="mt-3.5 grid grid-cols-2 gap-3 border-b border-dashed border-[#243B62]/22 pb-3.5 text-xs">
          <div>
            <span className="block font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.07em] text-[#51703E]">
              Accomplished
            </span>
            <p className="mt-1 font-medium text-[#243B62]">
              {summary.completedTitles.length > 0
                ? summary.completedTitles.join(', ')
                : 'Quiet page—nothing placed.'}
            </p>
            <p className="mt-1 font-mono-tabular text-[11px] text-[#51703E]">
              Readiness {summary.nextReadiness}% ({summary.readinessDelta >= 0 ? '+' : ''}
              {summary.readinessDelta}%)
              {summary.earnedMoney > 0 ? ` · +₹${summary.earnedMoney}` : ''}
            </p>
          </div>

          <div>
            <span className="block font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.07em] text-[#C93D45]">
              Sacrificed
            </span>
            <p className="mt-1 font-medium text-[#243B62]/85">
              {summary.spentMoney > 0 ? `₹${summary.spentMoney} spent` : '₹0 spent'}
              {summary.refusedTitles.length > 0
                ? ` · Refused ${summary.refusedTitles.join(', ')}`
                : ''}
            </p>
            <p
              className={`mt-1 font-mono-tabular text-[11px] font-semibold ${
                summary.exhaustedWarning ? 'text-[#C93D45]' : 'text-[#243B62]/70'
              }`}
            >
              {summary.exhaustedWarning
                ? `Exhausted: Day ${paddedNext} starts at ${summary.tomorrowEnergyCap}/4`
                : `Tomorrow energy: ${summary.tomorrowEnergyCap}/4`}
            </p>
          </div>
        </div>

        {/* Returning Problems Preview */}
        <div className="mt-3.5">
          <div className="mb-2 flex items-baseline justify-between">
            <h3 className="font-display text-[15px] font-semibold text-[#243B62]">
              Waiting on Day {paddedNext}
            </h3>
            <span className="font-mono-tabular text-[10.5px] font-semibold text-[#243B62]/68">
              ₹{summary.remainingMoney} carried over
            </span>
          </div>

          {summary.deferredTasks.length > 0 ? (
            <div className="space-y-1.5">
              {summary.incomingTasks
                .filter((t) => t.returnedFromKal)
                .map((task) => (
                  <div
                    key={task.id}
                    className="flex items-center justify-between gap-3 rounded-[4px] border border-dashed border-[#C93D45]/60 bg-[#E65B62]/10 px-3 py-1.5"
                  >
                    <div className="min-w-0 text-xs">
                      <span className="font-bold tracking-[0.04em] text-[#8C262C]">
                        {task.title}
                      </span>
                      <span className="ml-2 font-mono-tabular text-[11px] text-[#8C262C]/85">
                        returned: {task.grownFromCells ?? task.cellCount} → {task.cellCount} cells
                      </span>
                    </div>
                    <TaskShapeMini task={task} cellPx={10} />
                  </div>
                ))}
            </div>
          ) : (
            <p className="text-xs italic text-[#243B62]/68">
              No postponed tasks spilled over tonight.
            </p>
          )}

          {/* Pre-sleep consequence warnings */}
          {summary.warnings && summary.warnings.length > 0 && (
            <div className="mt-3 rounded-[4px] border border-[#C93D45]/45 bg-[#FDF0EC] px-3 py-2">
              <p className="font-mono-tabular text-[9.5px] font-bold uppercase tracking-[0.08em] text-[#B8323A]">
                Before you turn the page
              </p>
              <ul className="mt-1 space-y-0.5 text-[11.5px] font-medium text-[#6B1A1F]">
                {summary.warnings.map((w) => (
                  <li key={w}>• {w}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Tomorrow narrative hook */}
          <p className="font-display mt-3 border-t border-dashed border-[#243B62]/18 pt-2.5 text-[13.5px] italic text-[#243B62]/82">
            Next morning: {summary.tomorrowTeaser}
          </p>
        </div>

        {/* Actions */}
        <div className="mt-4 flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="kal-btn-paper kal-focus min-h-[44px] rounded-[4px] px-4 py-2 text-xs font-semibold tracking-[0.06em] whitespace-nowrap cursor-pointer"
          >
            STAY ON DAY {paddedDay}
          </button>
          <button
            type="button"
            onClick={onConfirmTurnPage}
            className="kal-btn-primary kal-focus flex min-h-[44px] items-center justify-center gap-2 rounded-[4px] px-5 py-2 text-xs font-semibold tracking-[0.06em] whitespace-nowrap cursor-pointer"
          >
            <span>TURN TO DAY {paddedNext}</span>
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
          </button>
        </div>
      </div>
    </div>
  );
};
