import React, { useState } from 'react';
import { Smartphone, Check } from 'lucide-react';
import { BrassPin } from './DeskProps';
import { playGlassClick, playPhoneBuzz } from '../utils/sound';

interface PhoneRepairModalProps {
  open: boolean;
  cost: number;
  soundEnabled: boolean;
  onComplete: () => void;
}

export const PhoneRepairModal: React.FC<PhoneRepairModalProps> = ({
  open,
  cost,
  soundEnabled,
  onComplete,
}) => {
  const [fixed, setFixed] = useState<[boolean, boolean, boolean]>([false, false, false]);

  if (!open) return null;

  const doneCount = fixed.filter(Boolean).length;
  const allDone = doneCount === 3;

  const handleTapCrack = (idx: 0 | 1 | 2) => {
    if (fixed[idx]) return;
    playGlassClick(soundEnabled, 560 + idx * 140);
    setFixed((prev) => {
      const next: [boolean, boolean, boolean] = [...prev];
      next[idx] = true;
      if (next.every(Boolean)) {
        window.setTimeout(() => playPhoneBuzz(soundEnabled), 140);
      }
      return next;
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="phone-repair-title"
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#180E07]/76 px-4 py-6"
    >
      <div
        className="kal-paper-surface kal-paper-grain relative w-full max-w-[400px] rounded-[6px] border border-[#795B43]/46 p-5 sm:p-6"
        style={{
          boxShadow: '0 28px 60px -12px rgba(10, 5, 2, 0.78)',
        }}
      >
        <BrassPin color="brass" className="absolute -top-1.5 left-1/2 -translate-x-1/2" />

        <div className="flex items-center gap-2 border-b border-[#243B62]/18 pb-2.5">
          <Smartphone className="h-4 w-4 text-[#C93D45]" />
          <h2 id="phone-repair-title" className="font-display text-lg font-bold text-[#243B62]">
            Local Repair Shop · ₹{cost}
          </h2>
        </div>

        <p className="mt-2.5 text-xs text-[#243B62]/78">
          Press all three lifted glass strips flat to reseal the screen before tonight’s blueprint message.
        </p>

        {/* Interactive Phone Screen */}
        <div
          className="relative mx-auto mt-4 flex h-[230px] w-[148px] flex-col justify-between overflow-hidden rounded-[16px] border-[4px] border-[#1F242C] p-2.5"
          style={{
            background: allDone
              ? 'linear-gradient(160deg, #1E3A34 0%, #102420 100%)'
              : 'linear-gradient(160deg, #1D1E22 0%, #0E0F12 100%)',
            boxShadow: '0 14px 28px rgba(10, 5, 2, 0.45)',
          }}
        >
          <div className="mx-auto h-1 w-10 rounded-full bg-[#3A404B]" />

          <div className="flex flex-1 flex-col justify-center gap-2.5 py-2">
            {([0, 1, 2] as const).map((idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleTapCrack(idx)}
                className={`kal-focus relative flex h-11 w-full items-center justify-center rounded-[4px] border text-[10px] font-mono-tabular font-semibold tracking-[0.06em] transition-all cursor-pointer ${
                  fixed[idx]
                    ? 'border-[#71965B]/80 bg-[#71965B]/25 text-[#DDF0D2]'
                    : 'border-dashed border-[#E65B62]/85 bg-[#E65B62]/15 text-[#FFD2D4] hover:bg-[#E65B62]/30'
                }`}
                style={{
                  transform: fixed[idx] ? 'rotate(0deg)' : `rotate(${idx === 1 ? 3 : -3}deg)`,
                }}
              >
                {fixed[idx] ? (
                  <span className="flex items-center gap-1">
                    <Check className="h-3 w-3" /> SEALED
                  </span>
                ) : (
                  <span>TAP STRIP {idx + 1}</span>
                )}
              </button>
            ))}
          </div>

          <p className="text-center font-mono-tabular text-[9px] text-[#DCE6DF]/75">
            {allDone ? 'Wing 204 online!' : `${doneCount} / 3 aligned`}
          </p>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            disabled={!allDone}
            onClick={() => {
              setFixed([false, false, false]);
              onComplete();
            }}
            className="kal-btn-primary kal-focus h-10 rounded-[4px] px-5 text-xs font-semibold tracking-[0.06em] disabled:opacity-40 cursor-pointer"
          >
            {allDone ? 'RETURN TO DESK' : 'FINISH REPAIR'}
          </button>
        </div>
      </div>
    </div>
  );
};
