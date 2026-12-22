import React from 'react';
import { X } from 'lucide-react';
import { DayRecord } from '../types/game';
import { BrassPin } from './DeskProps';

interface WeekReviewModalProps {
  open: boolean;
  dayRecords: DayRecord[];
  onClose: () => void;
}

export const WeekReviewModal: React.FC<WeekReviewModalProps> = ({
  open,
  dayRecords,
  onClose,
}) => {
  if (!open) return null;

  const sorted = [...dayRecords].sort((a, b) => a.day - b.day);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="review-week-title"
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#180E07]/74 px-3 py-5 sm:px-5"
      onClick={onClose}
    >
      <div
        className="kal-paper-surface kal-paper-grain relative flex max-h-[88dvh] w-full max-w-[680px] flex-col rounded-[6px] border border-[#795B43]/44 p-5 sm:p-7"
        style={{
          boxShadow: '0 26px 58px -12px rgba(10, 5, 2, 0.72)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <BrassPin color="brass" className="absolute -top-1.5 left-1/2 -translate-x-1/2" />

        <div className="flex shrink-0 items-start justify-between border-b border-[#243B62]/20 pb-3">
          <div>
            <p className="font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.08em] text-[#243B62]/65">
              Saved Record · Days 01–07
            </p>
            <h2
              id="review-week-title"
              className="font-display mt-0.5 text-2xl font-bold text-[#243B62]"
            >
              Review My Week
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close week review"
            className="kal-focus -mr-1 -mt-1 flex h-11 w-11 items-center justify-center rounded-[4px] text-[#243B62]/70 hover:bg-[#243B62]/10 hover:text-[#243B62] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 flex-1 space-y-3 overflow-y-auto pr-1">
          {sorted.length === 0 ? (
            <p className="py-8 text-center font-display italic text-[#243B62]/70">
              No completed days recorded yet.
            </p>
          ) : (
            sorted.map((rec) => (
              <article
                key={rec.day}
                className="rounded-[4px] border border-[#243B62]/18 bg-[#FFF9ED]/72 p-3.5 sm:p-4"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-dashed border-[#243B62]/20 pb-2">
                  <h3 className="font-display text-lg font-bold text-[#243B62]">
                    Day {String(rec.day).padStart(2, '0')}
                    <span className="ml-2 text-sm font-normal italic text-[#243B62]/68">
                      {rec.dayName}
                    </span>
                  </h3>
                  <div className="flex flex-wrap items-center gap-2.5 font-mono-tabular text-[11px] text-[#243B62]/78">
                    <span>₹{rec.startBudget} → ₹{rec.endBudget}</span>
                    <span aria-hidden="true">·</span>
                    <span>Prep {rec.readinessAfter}%</span>
                    <span aria-hidden="true">·</span>
                    <span>Energy {rec.energyRemaining}/{rec.energyMax ?? 4}</span>
                  </div>
                </div>

                {rec.decision && (
                  <p className="mt-2 rounded-[3px] border border-dashed border-[#243B62]/18 bg-[#F4D8AE]/22 px-2.5 py-1.5 text-[11.5px] text-[#243B62]/85">
                    <strong className="font-semibold text-[#243B62]">Decision:</strong>{' '}
                    {rec.decision.choiceLabel}
                  </p>
                )}

                <div className="mt-2.5 grid grid-cols-1 gap-2 text-xs sm:grid-cols-3">
                  <div>
                    <span className="block text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#51703E]">
                      Completed ({rec.completedTasks.length})
                    </span>
                    {rec.completedTasks.length === 0 ? (
                      <span className="text-[#243B62]/50">None</span>
                    ) : (
                      <ul className="mt-1 space-y-0.5 text-[#243B62]/88">
                        {rec.completedTasks.map((t) => (
                          <li key={t.id} className="font-medium">
                            {t.title} ({t.costLabel})
                            {t.returnedFromKal ? ' · returned' : ''}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div>
                    <span className="block text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#C93D45]">
                      Postponed ({rec.deferredTasks.length})
                    </span>
                    {rec.deferredTasks.length === 0 ? (
                      <span className="text-[#243B62]/50">None</span>
                    ) : (
                      <ul className="mt-1 space-y-0.5 text-[#8C262C]">
                        {rec.deferredTasks.map((t) => (
                          <li key={t.id} className="font-medium">
                            {t.title} ({t.cellCount} → {Math.min(4, t.cellCount + 1)} cells)
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div>
                    <span className="block text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#243B62]/62">
                      Refused / Left ({rec.refusedTasks.length + rec.unhandledTasks.length})
                    </span>
                    {rec.refusedTasks.length + rec.unhandledTasks.length === 0 ? (
                      <span className="text-[#243B62]/50">None</span>
                    ) : (
                      <ul className="mt-1 space-y-0.5 text-[#243B62]/72">
                        {rec.refusedTasks.map((t) => (
                          <li key={t.id} className="line-through">
                            {t.title}
                          </li>
                        ))}
                        {rec.unhandledTasks.map((t) => (
                          <li key={t.id} className="italic">
                            {t.title} (left)
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </article>
            ))
          )}
        </div>

        <div className="mt-4 flex shrink-0 justify-end border-t border-[#243B62]/18 pt-3">
          <button
            type="button"
            onClick={onClose}
            className="kal-btn-primary kal-focus min-h-[44px] rounded-[4px] px-5 py-2 text-xs font-semibold tracking-[0.06em] cursor-pointer"
          >
            CLOSE REVIEW
          </button>
        </div>
      </div>
    </div>
  );
};
