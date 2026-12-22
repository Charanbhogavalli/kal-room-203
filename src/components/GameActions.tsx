import React from 'react';
import { ArrowRightCircle, Ban, Moon, RotateCw, Handshake } from 'lucide-react';

interface GameActionsProps {
  hasSelectedTask: boolean;
  isFinalDay?: boolean;
  hasDebt?: boolean;
  onRotate?: () => void;
  onBorrow?: () => void;
  onPushToKal: () => void;
  onRefuse: () => void;
  onSleepEndDay: () => void;
}

export const GameActions: React.FC<GameActionsProps> = ({
  hasSelectedTask,
  isFinalDay = false,
  hasDebt = false,
  onRotate,
  onBorrow,
  onPushToKal,
  onRefuse,
  onSleepEndDay,
}) => {
  return (
    <nav
      aria-label="Daily Actions"
      className="mx-auto w-full max-w-[1060px] shrink-0 px-3 pb-3.5 pt-2 sm:px-6 sm:pb-4 sm:pt-1.5"
    >
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:justify-center sm:gap-2.5">

        {onRotate && (
          <button
            type="button"
            onClick={onRotate}
            disabled={!hasSelectedTask}
            title="Rotate selected block (key: R)"
            className={`kal-btn-paper kal-focus flex min-h-[44px] items-center justify-center gap-1.5 rounded-[4px] px-3.5 py-2 text-xs font-semibold tracking-[0.06em] whitespace-nowrap disabled:opacity-50 cursor-pointer ${
              hasSelectedTask ? 'ring-1 ring-[#243B62]/40' : ''
            }`}
          >
            <RotateCw className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
            <span>ROTATE</span>
          </button>
        )}

        {onBorrow && (
          <button
            type="button"
            onClick={onBorrow}
            title="Borrow emergency cash or repay active IOU"
            className={`kal-btn-paper kal-focus flex min-h-[44px] items-center justify-center gap-1.5 rounded-[4px] px-3.5 py-2 text-xs font-semibold tracking-[0.06em] whitespace-nowrap cursor-pointer ${
              hasDebt ? 'border-[#C93D45]/70 text-[#8C262C]' : ''
            }`}
          >
            <Handshake className="h-3.5 w-3.5 shrink-0" strokeWidth={2.1} />
            <span>{hasDebt ? 'IOU' : 'BORROW'}</span>
          </button>
        )}

        <button
          type="button"
          onClick={onPushToKal}
          title="Postpone to tomorrow — returns 1 cell bigger"
          className={`kal-btn-coral kal-focus flex min-h-[44px] items-center justify-center gap-1.5 rounded-[4px] px-3.5 py-2 text-xs font-semibold tracking-[0.06em] whitespace-nowrap cursor-pointer ${
            hasSelectedTask ? 'ring-2 ring-[#E65B62]/55 ring-offset-1 ring-offset-transparent' : ''
          }`}
        >
          <ArrowRightCircle className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
          <span>PUSH TO KAL</span>
        </button>

        <button
          type="button"
          onClick={onRefuse}
          title="Skip permanently — gone from tomorrow's page"
          className="kal-btn-paper kal-focus flex min-h-[44px] items-center justify-center gap-1.5 rounded-[4px] px-3.5 py-2 text-xs font-semibold tracking-[0.06em] whitespace-nowrap cursor-pointer"
        >
          <Ban className="h-3.5 w-3.5 shrink-0 text-[#243B62]/78" strokeWidth={2.2} />
          <span>REFUSE</span>
        </button>

        <button
          type="button"
          onClick={onSleepEndDay}
          className="kal-btn-primary kal-focus flex min-h-[44px] items-center justify-center gap-1.5 rounded-[4px] px-5 py-2 text-xs font-semibold tracking-[0.06em] whitespace-nowrap cursor-pointer sm:px-6"
        >
          <Moon className="h-3.5 w-3.5 shrink-0 text-[#F4D8AE]" strokeWidth={2.2} />
          <span>{isFinalDay ? 'FINISH WEEK' : 'SLEEP & END DAY'}</span>
        </button>
      </div>
      <p className="mt-1.5 text-center font-mono-tabular text-[10px] tracking-[0.04em] text-[#F4D8AE]/75">
        Grid = do today · Push to Kal = returns bigger · Refuse = gone forever
      </p>
    </nav>
  );
};
