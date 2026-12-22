import React from 'react';
import { ArrowRight } from 'lucide-react';
import {
  AnalogClockProp,
  LoosePaperBlocksProp,
  RupeeWalletProp,
  SevenDayCalendarProp,
  WoodenPencilProp,
} from './DeskProps';

interface TitleScreenProps {
  onStart: () => void;
  onHowToPlay: () => void;
  savedRunStatus?: 'none' | 'in_progress' | 'completed';
  savedDay?: number;
  savedMoney?: number;
  is3dBackdrop?: boolean;
  onNewWeek?: () => void;
}

const SPIRAL_COUNT = 12;

export const TitleScreen: React.FC<TitleScreenProps> = ({
  onStart,
  onHowToPlay,
  savedRunStatus = 'none',
  savedDay = 1,
  savedMoney = 500,
  is3dBackdrop = false,
  onNewWeek,
}) => {
  return (
    <main className="pointer-events-none relative flex min-h-screen min-h-[100dvh] w-full flex-col items-center justify-center overflow-hidden px-5 py-10 sm:px-8 sm:py-12">
      {/* Surrounding Hostel Desk Props (hidden when live 3D Room 203 diorama fills the screen) */}
      {!is3dBackdrop && (
        <>
          <SevenDayCalendarProp
            className="kal-float-alt hidden md:block md:fixed md:left-[3%] md:top-[5%] lg:left-[6%] lg:top-[8%] xl:left-[9%]"
            style={{ ['--kal-rot' as string]: '-6deg' }}
          />

          <AnalogClockProp
            className="hidden md:block md:fixed md:right-[4%] md:top-[6%] md:h-24 md:w-24 lg:right-[7%] lg:top-[8%] lg:h-32 lg:w-32 xl:right-[10%] xl:h-36 xl:w-36"
            style={{ transform: 'rotate(4deg)' }}
          />

          <RupeeWalletProp
            className="kal-float-gentle hidden lg:block lg:fixed lg:bottom-[8%] lg:left-[5%] xl:bottom-[10%] xl:left-[8%]"
            style={{ ['--kal-rot' as string]: '7deg' }}
          />

          <WoodenPencilProp
            className="hidden lg:block lg:fixed lg:right-[2%] lg:top-[48%] lg:w-52 xl:right-[6%] xl:top-[46%] xl:w-64"
            style={{ transform: 'rotate(-68deg)' }}
          />

          <LoosePaperBlocksProp className="hidden lg:block" />
        </>
      )}

      {/* CENTERPIECE: Physical Cream Spiral Notebook Cover */}
      <section
        aria-label="KAL Title Notebook"
        className="pointer-events-auto relative z-10 w-full max-w-[440px] sm:max-w-[500px] lg:max-w-[540px]"
        style={{
          transform: 'rotate(-1deg)',
        }}
      >
        {/* Subtle stacked page overhang underneath cover */}
        <div
          aria-hidden="true"
          className="absolute -bottom-1.5 -right-1.5 top-2 left-4 rounded-r-[12px] border border-[#795B43]/30 bg-[#EFE0C3]"
          style={{ zIndex: -1 }}
        />

        {/* Spiral wire rings along left spine */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-[16px] top-6 bottom-6 z-30 flex flex-col justify-between sm:-left-[18px] sm:top-8 sm:bottom-8"
        >
          {Array.from({ length: SPIRAL_COUNT }).map((_, i) => (
            <div key={i} className="flex h-[9px] items-center sm:h-[11px]">
              <div className="kal-spiral-ring !h-[7.5px] !w-[47px] sm:!h-[8.5px] sm:!w-[59px]" />
            </div>
          ))}
        </div>

        {/* Main Cover Body */}
        <div className="kal-notebook-shell kal-paper-cover kal-paper-grain flex overflow-hidden">
          {/* Stitched navy cloth binding spine */}
          <div className="kal-notebook-spine relative w-6 shrink-0 sm:w-8">
            <div
              aria-hidden="true"
              className="absolute inset-y-4 right-1.5 border-r border-dashed border-[#F4D8AE]/30"
            />
          </div>

          {/* Punch-hole column & Cover content */}
          <div className="relative flex flex-1 flex-col px-6 pb-8 pt-7 sm:px-10 sm:pb-11 sm:pt-10">
            {/* Punched binding holes */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-6 left-1.5 top-6 flex flex-col justify-between sm:bottom-8 sm:left-2 sm:top-8"
            >
              {Array.from({ length: SPIRAL_COUNT }).map((_, i) => (
                <div key={i} className="kal-spiral-hole !h-[9px] !w-[9px] sm:!h-[11px] sm:!w-[11px]" />
              ))}
            </div>

            {/* Subtle top notebook label band (unboxed editorial typography) */}
            <div className="ml-4 flex items-center justify-between border-b border-[#243B62]/18 pb-2.5 text-[11px] tracking-[0.06em] text-[#243B62]/65 sm:ml-6">
              <span className="font-mono-tabular uppercase">Hostel Desk · Vol. I</span>
              <span className="font-mono-tabular">₹500 / 7 Days</span>
            </div>

            {/* Embossed Inner Title Frame */}
            <div className="ml-4 mt-7 flex flex-col items-center text-center sm:ml-6 sm:mt-10">
              {/* Hairline decorative cover rule with tiny coral center stitch */}
              <div aria-hidden="true" className="mb-5 flex w-36 items-center gap-3">
                <span className="h-px flex-1 bg-[#243B62]/28" />
                <span className="h-2 w-2 rotate-45 border border-[#E65B62]/80 bg-[#E65B62]" />
                <span className="h-px flex-1 bg-[#243B62]/28" />
              </div>

              {/* Main Game Wordmark */}
              <h1
                className="font-display select-none text-[clamp(4.4rem,13vw,6.8rem)] font-bold leading-[0.9] tracking-[-0.04em] text-[#243B62]"
                style={{
                  textShadow: '0 2px 0 rgba(255, 248, 232, 0.72)',
                }}
              >
                KAL
              </h1>

              {/* Tagline */}
              <p className="font-display mt-4 max-w-[28ch] text-balance text-lg italic leading-snug text-[#243B62] sm:text-xl">
                “Kal was yesterday. Kal is tomorrow.”
              </p>

              {/* Hairline rule */}
              <div aria-hidden="true" className="my-6 h-px w-24 bg-[#243B62]/22" />

              {/* Supporting text */}
              <p className="font-mono-tabular max-w-[34ch] text-[11.5px] leading-relaxed tracking-[0.02em] text-[#243B62]/82 sm:text-[12.5px]">
                ₹500. 7 days. Reach Sunday prepared, fee &amp; rent paid, and debt-free.
              </p>

              {/* Actions */}
              <div className="mt-8 flex w-full max-w-[290px] flex-col items-center gap-3 sm:mt-9">
                <button
                  type="button"
                  onClick={onStart}
                  className="kal-btn-primary kal-focus group flex min-h-[50px] w-full items-center justify-center gap-2.5 rounded-[4px] px-7 py-3.5 text-sm font-semibold tracking-[0.06em] whitespace-nowrap cursor-pointer"
                >
                  <span>
                    {savedRunStatus === 'completed'
                      ? 'VIEW YOUR WEEK'
                      : savedRunStatus === 'in_progress'
                      ? `CONTINUE DAY ${String(savedDay).padStart(2, '0')}`
                      : 'START YOUR WEEK'}
                  </span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1"
                    strokeWidth={2.2}
                  />
                </button>

                <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
                  <button
                    type="button"
                    onClick={onHowToPlay}
                    className="kal-focus min-h-[42px] px-3 py-2 text-xs font-semibold tracking-[0.12em] text-[#243B62]/85 underline decoration-[#243B62]/30 decoration-1 underline-offset-[6px] transition-colors hover:text-[#243B62] hover:decoration-[#E65B62] whitespace-nowrap cursor-pointer"
                  >
                    HOW TO PLAY
                  </button>

                  {savedRunStatus !== 'none' && onNewWeek && (
                    <button
                      type="button"
                      onClick={onNewWeek}
                      className="kal-focus min-h-[42px] px-3 py-2 text-xs font-semibold tracking-[0.08em] text-[#8C262C] underline decoration-[#E65B62]/45 decoration-1 underline-offset-[6px] transition-colors hover:text-[#B8323A] hover:decoration-[#B8323A] whitespace-nowrap cursor-pointer"
                    >
                      NEW WEEK
                    </button>
                  )}
                </div>

                {savedRunStatus !== 'none' && (
                  <p className="font-mono-tabular text-[11px] text-[#243B62]/66">
                    {savedRunStatus === 'completed'
                      ? `Saved ending · ₹${savedMoney} remaining`
                      : `Saved at Day ${String(savedDay).padStart(2, '0')} · ₹${savedMoney} left`}
                  </p>
                )}
              </div>
            </div>

            {/* Quiet bottom notebook margin note */}
            <div className="ml-4 mt-8 flex items-center justify-between border-t border-[#243B62]/15 pt-3 sm:ml-6 sm:mt-10">
              <span className="font-display text-[12px] italic text-[#243B62]/65">
                Tomorrow is built from what you avoid today.
              </span>
            </div>
          </div>

          {/* Right edge subtle folded ribbon bookmark peeking out bottom */}
          <div
            aria-hidden="true"
            className="absolute -bottom-5 right-9 z-20 h-8 w-5 bg-[#E65B62]"
            style={{
              clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 72%, 0 100%)',
              boxShadow: '0 4px 8px rgba(24, 14, 7, 0.35)',
            }}
          />
        </div>
      </section>

      {/* Compact mobile visual footnote showing ₹500 · 7 days strip when side props are hidden */}
      <div
        aria-hidden="true"
        className="mt-8 flex items-center gap-4 text-[11px] font-mono-tabular text-[#F4D8AE]/85 sm:hidden"
      >
        <span>Day 01 / 07</span>
        <span>·</span>
        <span>Budget ₹500</span>
        <span>·</span>
        <span>Hostel Desk</span>
      </div>
    </main>
  );
};
