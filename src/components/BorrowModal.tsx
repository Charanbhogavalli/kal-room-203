import React from 'react';
import { X, Handshake, Store } from 'lucide-react';
import { DebtSource } from '../types/game';
import { BrassPin } from './DeskProps';

interface BorrowModalProps {
  open: boolean;
  borrowLimit: number;
  shopInterest: number;
  raviTrust: number;
  currentDebt: number;
  currentSource: DebtSource;
  currentMoney: number;
  onBorrow: (source: 'ravi' | 'shop') => void;
  onRepay: () => void;
  onClose: () => void;
}

export const BorrowModal: React.FC<BorrowModalProps> = ({
  open,
  borrowLimit,
  shopInterest,
  raviTrust,
  currentDebt,
  currentSource,
  currentMoney,
  onBorrow,
  onRepay,
  onClose,
}) => {
  if (!open) return null;

  const canBorrowRavi = raviTrust >= 0 && currentDebt === 0;
  const shopTotal = borrowLimit + shopInterest;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="borrow-title"
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#180E07]/74 px-4 py-6"
      onClick={onClose}
    >
      <div
        className="kal-paper-surface kal-paper-grain relative w-full max-w-[440px] rounded-[6px] border border-[#795B43]/46 p-5 sm:p-6"
        style={{
          boxShadow: '0 28px 60px -12px rgba(10, 5, 2, 0.78)',
          transform: 'rotate(0.4deg)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <BrassPin color="coral" className="absolute -top-1.5 left-1/2 -translate-x-1/2" />

        <div className="flex items-start justify-between border-b border-[#243B62]/18 pb-3">
          <div>
            <p className="font-mono-tabular text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[#C93D45]">
              Kal Promise · Corkboard IOU
            </p>
            <h2 id="borrow-title" className="font-display mt-0.5 text-xl font-bold text-[#243B62]">
              {currentDebt > 0 ? `Active Debt: ₹${currentDebt}` : 'Emergency Borrowing'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close ledger"
            className="kal-focus -mr-1 -mt-1 flex h-10 w-10 items-center justify-center rounded-[4px] text-[#243B62]/70 hover:bg-[#243B62]/10 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {currentDebt > 0 ? (
          <div className="mt-4 space-y-3">
            <p className="text-sm text-[#243B62]/88">
              You owe <strong className="font-mono-tabular">₹{currentDebt}</strong> to{' '}
              <strong>{currentSource === 'ravi' ? 'Ravi (Room 204)' : 'the hostel shop'}</strong>, due by Sunday night.
            </p>
            <button
              type="button"
              disabled={currentMoney < currentDebt}
              onClick={onRepay}
              className="kal-btn-primary kal-focus flex h-11 w-full items-center justify-center rounded-[4px] text-xs font-semibold tracking-[0.06em] disabled:opacity-45 cursor-pointer"
            >
              {currentMoney >= currentDebt
                ? `REPAY ₹${currentDebt} & UNPIN IOU`
                : `NEED ₹${currentDebt - currentMoney} MORE TO REPAY`}
            </button>
          </div>
        ) : (
          <div className="mt-4 space-y-2.5">
            <p className="text-xs text-[#243B62]/78">
              Pulling money from tomorrow pins a crimson IOU tag to the corkboard. One active loan at a time; unpaid on Sunday ruins a clean win.
            </p>

            <button
              type="button"
              disabled={!canBorrowRavi}
              onClick={() => onBorrow('ravi')}
              className="kal-focus flex w-full items-start gap-3 rounded-[5px] border border-[#243B62]/28 bg-[#FFF9ED] p-3 text-left transition-colors hover:border-[#243B62] disabled:opacity-45 cursor-pointer"
            >
              <Handshake className="mt-0.5 h-4 w-4 shrink-0 text-[#51703E]" />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold text-[#243B62]">Borrow from Ravi</span>
                  <span className="font-mono-tabular text-[11px] font-semibold text-[#51703E]">
                    +₹{borrowLimit} · 0%
                  </span>
                </div>
                <p className="mt-0.5 text-[11.5px] text-[#243B62]/75">
                  {raviTrust < 0
                    ? 'Locked — Ravi doesn’t trust you enough right now.'
                    : 'Immediate Ravi -1 trust. Repay ₹' + borrowLimit + ' by Sunday (or -2 extra trust).'}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onBorrow('shop')}
              className="kal-focus flex w-full items-start gap-3 rounded-[5px] border border-[#243B62]/28 bg-[#FFF9ED] p-3 text-left transition-colors hover:border-[#243B62] cursor-pointer"
            >
              <Store className="mt-0.5 h-4 w-4 shrink-0 text-[#B8323A]" />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold text-[#243B62]">Hostel Shop Advance</span>
                  <span className="font-mono-tabular text-[11px] font-semibold text-[#C93D45]">
                    +₹{borrowLimit} · repay ₹{shopTotal}
                  </span>
                </div>
                <p className="mt-0.5 text-[11.5px] text-[#243B62]/75">
                  Adds +₹{shopInterest} interest and blocks 1 LEDGER cell on Saturday.
                </p>
              </div>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
