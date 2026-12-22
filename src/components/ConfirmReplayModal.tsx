import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { DifficultyMode } from '../types/game';
import { DIFFICULTY_CONFIGS } from '../data/difficultyData';
import { BrassPin } from './DeskProps';

interface ConfirmReplayModalProps {
  open: boolean;
  hasCompletedRun: boolean;
  initialDifficulty?: DifficultyMode;
  onCancel: () => void;
  onConfirm: (difficulty: DifficultyMode) => void;
}

export const ConfirmReplayModal: React.FC<ConfirmReplayModalProps> = ({
  open,
  hasCompletedRun,
  initialDifficulty = 'hard',
  onCancel,
  onConfirm,
}) => {
  const [selected, setSelected] = useState<DifficultyMode>(initialDifficulty);

  useEffect(() => {
    if (open) setSelected(initialDifficulty);
  }, [open, initialDifficulty]);

  if (!open) return null;

  const activeCfg = DIFFICULTY_CONFIGS[selected];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-replay-title"
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#180E07]/72 px-4 py-6"
      onClick={onCancel}
    >
      <div
        className="kal-paper-surface kal-paper-grain relative w-full max-w-[460px] rounded-[6px] border border-[#795B43]/44 p-6"
        style={{
          boxShadow: '0 26px 56px -12px rgba(10, 5, 2, 0.7)',
          transform: 'rotate(-0.4deg)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <BrassPin color="coral" className="absolute -top-1.5 left-1/2 -translate-x-1/2" />

        <div className="flex items-start justify-between border-b border-[#243B62]/18 pb-3">
          <div>
            <p className="font-mono-tabular text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#C93D45]">
              New Notebook
            </p>
            <h2
              id="confirm-replay-title"
              className="font-display mt-0.5 text-xl font-bold text-[#243B62]"
            >
              Start a fresh week?
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancel new week"
            className="kal-focus -mr-1 -mt-1 flex h-10 w-10 items-center justify-center rounded-[4px] text-[#243B62]/70 hover:bg-[#243B62]/10 hover:text-[#243B62] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[#243B62]/85">
          {hasCompletedRun
            ? 'Starting again will replace your saved completed week with a blank notebook starting on Day 01 with ₹500.'
            : 'Starting again will replace your current progress with a blank notebook starting on Day 01 with ₹500.'}
        </p>

        {/* Difficulty Selector — applies strictly to the new run */}
        <div className="mt-4 border-t border-dashed border-[#243B62]/20 pt-3.5">
          <p className="font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.08em] text-[#243B62]/72">
            Difficulty (New Game Only)
          </p>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {(['normal', 'hard', 'nightmare'] as const).map((mode) => {
              const isSelected = selected === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setSelected(mode)}
                  className={`kal-focus flex h-10 items-center justify-center rounded-[4px] border text-[11px] font-semibold uppercase tracking-[0.05em] whitespace-nowrap cursor-pointer ${
                    isSelected
                      ? 'border-[#243B62] bg-[#243B62] text-[#FAF1DF]'
                      : 'border-[#243B62]/24 bg-[#FFF9ED] text-[#243B62] hover:bg-[#243B62]/10'
                  }`}
                >
                  {mode}
                </button>
              );
            })}
          </div>
          <p className="mt-2 font-mono-tabular text-[11px] text-[#243B62]/75">
            {activeCfg.tagline} · Target {activeCfg.targetReadiness}% · Phone ₹{activeCfg.phoneRepairCost} · Fee ₹{activeCfg.feeStandard}
          </p>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="kal-btn-paper kal-focus min-h-[44px] rounded-[4px] px-4 py-2 text-xs font-semibold tracking-[0.06em] whitespace-nowrap cursor-pointer"
          >
            KEEP THIS WEEK
          </button>
          <button
            type="button"
            onClick={() => onConfirm(selected)}
            className="kal-btn-primary kal-focus min-h-[44px] rounded-[4px] px-5 py-2 text-xs font-semibold tracking-[0.06em] whitespace-nowrap cursor-pointer"
          >
            START {activeCfg.label.toUpperCase()} (₹500)
          </button>
        </div>
      </div>
    </div>
  );
};
