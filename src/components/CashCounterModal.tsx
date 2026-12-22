import React, { useState } from 'react';
import { X, RotateCcw, Stamp } from 'lucide-react';
import { BrassPin } from './DeskProps';
import { playNoteSnap, playStampThunk } from '../utils/sound';

interface CashCounterModalProps {
  open: boolean;
  title: string;
  amount: number;
  walletBalance: number;
  isStampAction?: boolean;
  soundEnabled: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

const DENOMS = [
  { value: 100, bg: '#D6D9E8', border: '#545B82', text: '#242A48' },
  { value: 50, bg: '#C6E2E8', border: '#3E7280', text: '#1C3F4A' },
  { value: 20, bg: '#EFE3B5', border: '#8D732E', text: '#423410' },
  { value: 10, bg: '#E3CBB3', border: '#7B573A', text: '#3A2618' },
];

export const CashCounterModal: React.FC<CashCounterModalProps> = ({
  open,
  title,
  amount,
  walletBalance,
  isStampAction = false,
  soundEnabled,
  onCancel,
  onConfirm,
}) => {
  const [selected, setSelected] = useState<number[]>([]);
  const total = selected.reduce((s, n) => s + n, 0);
  const exact = total === amount;
  const over = total > amount;

  if (!open) return null;

  const handleAdd = (val: number) => {
    if (total + val > walletBalance || selected.length >= 10) return;
    playNoteSnap(soundEnabled);
    setSelected((prev) => [...prev, val]);
  };

  const handleExact = () => {
    let rem = amount;
    const notes: number[] = [];
    for (const d of [100, 50, 20, 10]) {
      while (rem >= d && notes.length < 10) {
        notes.push(d);
        rem -= d;
      }
    }
    playNoteSnap(soundEnabled);
    setSelected(notes);
  };

  const handleConfirm = () => {
    if (total < amount) return;
    if (isStampAction) playStampThunk(soundEnabled);
    else playNoteSnap(soundEnabled);
    setSelected([]);
    onConfirm();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cash-counter-title"
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#180E07]/74 px-4 py-6"
      onClick={onCancel}
    >
      <div
        className="kal-paper-surface kal-paper-grain relative w-full max-w-[440px] rounded-[6px] border border-[#795B43]/46 p-5 sm:p-6"
        style={{
          boxShadow: '0 28px 60px -12px rgba(10, 5, 2, 0.75)',
          transform: 'rotate(-0.4deg)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <BrassPin color="coral" className="absolute -top-1.5 left-1/2 -translate-x-1/2" />

        <div className="flex items-start justify-between border-b border-[#243B62]/18 pb-3">
          <div>
            <p className="font-mono-tabular text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[#C93D45]">
              Hand Over Cash · {walletBalance - amount < 40 ? 'Wallet Warning' : 'Wallet Check'}
            </p>
            <h2 id="cash-counter-title" className="font-display mt-0.5 text-xl font-bold text-[#243B62]">
              {title} — ₹{amount}
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancel payment"
            className="kal-focus -mr-1 -mt-1 flex h-10 w-10 items-center justify-center rounded-[4px] text-[#243B62]/70 hover:bg-[#243B62]/10 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-3 text-xs text-[#243B62]/80">
          Leaving wallet at{' '}
          <strong className={`font-mono-tabular ${walletBalance - amount < 40 ? 'text-[#B8323A]' : 'text-[#243B62]'}`}>
            ₹{Math.max(0, walletBalance - amount)}
          </strong>{' '}
          after handing over {isStampAction ? 'and stamping your receipt' : 'the notes'}.
        </p>

        {/* Note tray */}
        <div className="mt-4 grid grid-cols-4 gap-2">
          {DENOMS.map((d) => (
            <button
              key={d.value}
              type="button"
              onClick={() => handleAdd(d.value)}
              disabled={total + d.value > walletBalance}
              className="kal-focus flex flex-col items-center justify-center rounded-[4px] border-2 px-1 py-3 font-mono-tabular text-sm font-bold transition-transform hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-40 cursor-pointer"
              style={{
                backgroundColor: d.bg,
                borderColor: d.border,
                color: d.text,
                boxShadow: '0 3px 0 rgba(24,14,7,0.22)',
              }}
            >
              <span>₹{d.value}</span>
              <span className="text-[9px] font-normal opacity-75">tap</span>
            </button>
          ))}
        </div>

        {/* Counted pile */}
        <div className="mt-4 flex min-h-[54px] flex-wrap items-center justify-between gap-2 rounded-[4px] border border-dashed border-[#243B62]/30 bg-[#FFF9ED] px-3 py-2">
          <div className="flex flex-wrap items-center gap-1">
            {selected.length === 0 ? (
              <span className="text-xs italic text-[#243B62]/50">Tap notes above to count out ₹{amount}…</span>
            ) : (
              selected.map((v, idx) => (
                <button
                  key={`${v}-${idx}`}
                  type="button"
                  onClick={() => {
                    playNoteSnap(soundEnabled);
                    setSelected((prev) => prev.filter((_, i) => i !== idx));
                  }}
                  title="Remove note"
                  className="rounded-[2px] border border-[#795B43]/40 bg-[#EFE3B5] px-1.5 py-0.5 font-mono-tabular text-[11px] font-semibold text-[#243B62] hover:bg-[#E65B62]/20 cursor-pointer"
                >
                  ₹{v}
                </button>
              ))
            )}
          </div>
          <span
            className={`font-mono-tabular text-sm font-bold ${
              exact ? 'text-[#51703E]' : over ? 'text-[#C93D45]' : 'text-[#243B62]'
            }`}
          >
            ₹{total} / ₹{amount}
          </span>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExact}
              className="kal-btn-paper kal-focus h-10 rounded-[4px] px-3 text-[11px] font-semibold tracking-[0.04em] cursor-pointer"
            >
              EXACT CHANGE
            </button>
            {selected.length > 0 && (
              <button
                type="button"
                onClick={() => setSelected([])}
                aria-label="Clear counted notes"
                className="kal-focus flex h-10 w-10 items-center justify-center rounded-[4px] border border-[#243B62]/25 text-[#243B62]/70 hover:bg-[#243B62]/10 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={handleConfirm}
            disabled={total < amount}
            className="kal-btn-primary kal-focus flex h-10 items-center gap-2 rounded-[4px] px-4 text-xs font-semibold tracking-[0.06em] disabled:opacity-45 cursor-pointer"
          >
            {isStampAction && <Stamp className="h-3.5 w-3.5" />}
            <span>{isStampAction ? 'PAY & STAMP' : over ? `PAY (₹${total - amount} change)` : 'HAND OVER'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
