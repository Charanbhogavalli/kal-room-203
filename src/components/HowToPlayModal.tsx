import React from 'react';
import { X } from 'lucide-react';
import { BrassPin } from './DeskProps';

interface HowToPlayModalProps {
  open: boolean;
  onClose: () => void;
  onStart?: () => void;
}

export const HowToPlayModal: React.FC<HowToPlayModalProps> = ({ open, onClose, onStart }) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="how-to-play-title"
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#180E07]/70 px-4 py-6"
      onClick={onClose}
    >
      <div
        className="kal-paper-surface kal-paper-grain relative w-full max-w-[460px] rounded-[6px] border border-[#795B43]/40 p-6 sm:p-8"
        style={{
          boxShadow: '0 24px 50px -12px rgba(10, 5, 2, 0.65)',
          transform: 'rotate(-0.6deg)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <BrassPin color="coral" className="absolute -top-1.5 left-1/2 -translate-x-1/2" />

        <div className="flex items-start justify-between border-b border-[#243B62]/18 pb-3">
          <div>
            <p className="font-mono-tabular text-[11px] uppercase tracking-[0.08em] text-[#243B62]/65">
              Field Guide · Stage 1
            </p>
            <h2
              id="how-to-play-title"
              className="font-display mt-1 text-2xl font-bold text-[#243B62]"
            >
              How to survive the week
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close how to play guide"
            className="kal-focus -mr-1 -mt-1 flex h-9 w-9 items-center justify-center rounded-[4px] text-[#243B62]/70 transition-colors hover:bg-[#243B62]/10 hover:text-[#243B62] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <ol className="mt-5 space-y-4 text-sm leading-relaxed text-[#243B62]/88">
          <li className="flex gap-3">
            <span className="font-mono-tabular mt-0.5 font-semibold text-[#E65B62]">01.</span>
            <span>
              <strong className="font-semibold text-[#243B62]">Fill your 4×4 day grid.</strong>{' '}
              Every morning starts with fixed responsibilities like Class already stamped onto the page.
            </span>
          </li>
          <li className="flex gap-3">
            <span className="font-mono-tabular mt-0.5 font-semibold text-[#C98109]">02.</span>
            <span>
              <strong className="font-semibold text-[#243B62]">Spend ₹500 wisely.</strong>{' '}
              Paper-cutout tasks cost money, time slots, and energy. Running dry forces hard refusals.
            </span>
          </li>
          <li className="flex gap-3">
            <span className="font-mono-tabular mt-0.5 font-semibold text-[#7655A5]">03.</span>
            <span>
              <strong className="font-semibold text-[#243B62]">Push to Kal — carefully.</strong>{' '}
              Nothing disappears. Postponed problems travel across the red thread to tomorrow, sometimes bigger.
            </span>
          </li>
        </ol>

        <p className="font-display mt-6 border-t border-dashed border-[#243B62]/22 pt-4 text-sm italic text-[#243B62]/72">
          “Tomorrow is built from what you avoid today.”
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="kal-btn-paper kal-focus min-h-[42px] rounded-[4px] px-4 py-2 text-xs font-semibold tracking-[0.06em] whitespace-nowrap cursor-pointer"
          >
            CLOSE
          </button>
          {onStart && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onStart();
              }}
              className="kal-btn-primary kal-focus min-h-[42px] rounded-[4px] px-5 py-2 text-xs font-semibold tracking-[0.06em] whitespace-nowrap cursor-pointer"
            >
              OPEN NOTEBOOK →
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
