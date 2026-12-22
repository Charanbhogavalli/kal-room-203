import React, { useState } from 'react';
import { PhoneCall, MailWarning, ZapOff } from 'lucide-react';
import { InterruptionChoice, InterruptionEvent } from '../data/storyData';
import { BrassPin } from './DeskProps';
import { playPaperRustle, playSoftChime } from '../utils/sound';

interface InterruptionModalProps {
  event: InterruptionEvent | null;
  soundEnabled: boolean;
  onChoose: (choice: InterruptionChoice) => void;
  onDismiss: () => void;
}

export const InterruptionModal: React.FC<InterruptionModalProps> = ({
  event,
  soundEnabled,
  onChoose,
  onDismiss,
}) => {
  const [picked, setPicked] = useState<InterruptionChoice | null>(null);

  if (!event) return null;

  const Icon =
    event.kind === 'power_cut'
      ? ZapOff
      : event.kind === 'note'
      ? MailWarning
      : PhoneCall;

  const handleSelect = (choice: InterruptionChoice) => {
    playSoftChime(soundEnabled);
    setPicked(choice);
    onChoose(choice);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="interruption-title"
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#0C0806]/80 px-4 py-6"
    >
      <div
        className="kal-paper-surface kal-paper-grain relative w-full max-w-[460px] rounded-[6px] border border-[#795B43]/50 p-5 sm:p-6"
        style={{
          boxShadow: '0 28px 64px -10px rgba(0, 0, 0, 0.85)',
          transform: 'rotate(-0.5deg)',
        }}
      >
        <BrassPin color="coral" className="absolute -top-1.5 left-1/2 -translate-x-1/2" />

        <div className="flex items-start gap-2.5 border-b border-[#243B62]/18 pb-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] bg-[#C93D45]/15 text-[#B8323A]">
            <Icon className="h-4.5 w-4.5" />
          </div>
          <div>
            <p className="font-mono-tabular text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[#C93D45]">
              {event.kicker}
            </p>
            <h2 id="interruption-title" className="font-display mt-0.5 text-xl font-bold text-[#243B62]">
              {event.title}
            </h2>
          </div>
        </div>

        {!picked ? (
          <>
            <p className="font-display mt-3.5 text-[15px] italic leading-relaxed text-[#243B62]/90">
              {event.prompt}
            </p>

            <div className="mt-4 space-y-2.5">
              {event.choices.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => handleSelect(ch)}
                  className="kal-focus flex w-full flex-col items-start gap-0.5 rounded-[5px] border border-[#243B62]/28 bg-[#FFF9ED] px-3.5 py-3 text-left transition-colors hover:border-[#243B62] hover:bg-[#FAF1DF] cursor-pointer"
                >
                  <div className="flex w-full items-baseline justify-between gap-2">
                    <span className="text-sm font-semibold text-[#243B62]">{ch.label}</span>
                    <span className="font-mono-tabular shrink-0 text-[10.5px] font-semibold text-[#C93D45]">
                      {ch.badge}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </>
        ) : (
          <div className="mt-4">
            <p className="font-display text-[15px] italic leading-relaxed text-[#243B62]">
              “{picked.outcomeText}”
            </p>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  playPaperRustle(soundEnabled);
                  setPicked(null);
                  onDismiss();
                }}
                className="kal-btn-primary kal-focus h-10 rounded-[4px] px-5 text-xs font-semibold tracking-[0.06em] cursor-pointer"
              >
                BACK TO ROOM 203
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
