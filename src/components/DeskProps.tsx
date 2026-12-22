import React, { useMemo } from 'react';
import { WEEK_DAYS } from '../data/prototypeData';

interface PropBaseProps {
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Small vintage analog hostel desk clock with gently sweeping real-time hands.
 */
export const AnalogClockProp: React.FC<PropBaseProps> = ({ className = '', style }) => {
  const { hourDeg, minuteDeg, secondDeg } = useMemo(() => {
    const now = new Date();
    const s = now.getSeconds();
    const m = now.getMinutes();
    const h = now.getHours() % 12;
    return {
      // Gentle afternoon default offset looks lovely (around 3:40 PM feel) while still sweeping
      hourDeg: (h === 0 ? 3 : h) * 30 + m * 0.5,
      minuteDeg: m * 6 + s * 0.1,
      secondDeg: s * 6,
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className={`select-none pointer-events-none ${className}`}
      style={style}
    >
      <div
        className="relative rounded-full"
        style={{
          width: '100%',
          height: '100%',
          boxShadow: 'var(--shadow-prop)',
          background:
            'radial-gradient(circle at 30% 25%, #e8c376 0%, #b9893e 54%, #6e4e1c 100%)',
          padding: '6px',
        }}
      >
        {/* Top crown knob */}
        <div
          className="absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-sm"
          style={{
            width: '16px',
            height: '8px',
            background: 'linear-gradient(90deg, #7d5922, #e0b765, #7d5922)',
            boxShadow: '0 2px 3px rgba(0,0,0,0.45)',
          }}
        />
        <svg viewBox="0 0 120 120" className="h-full w-full rounded-full">
          <defs>
            <radialGradient id="clockDialGrad" cx="38%" cy="32%" r="72%">
              <stop offset="0%" stopColor="#FFF7E6" />
              <stop offset="72%" stopColor="#F4D8AE" />
              <stop offset="100%" stopColor="#DEC092" />
            </radialGradient>
          </defs>
          <circle cx="60" cy="60" r="56" fill="url(#clockDialGrad)" stroke="#5A4223" strokeWidth="1.5" />
          <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(36,59,98,0.16)" strokeWidth="0.8" />

          {/* Hour tick marks */}
          {Array.from({ length: 12 }).map((_, i) => {
            const angle = (i * 30 * Math.PI) / 180;
            const isMajor = i % 3 === 0;
            const r1 = isMajor ? 41 : 44;
            const r2 = 49;
            return (
              <line
                key={i}
                x1={60 + Math.sin(angle) * r1}
                y1={60 - Math.cos(angle) * r1}
                x2={60 + Math.sin(angle) * r2}
                y2={60 - Math.cos(angle) * r2}
                stroke="#243B62"
                strokeWidth={isMajor ? 2.4 : 1.1}
                strokeLinecap="round"
              />
            );
          })}

          {/* Subtle dial numerals */}
          <text
            x="60"
            y="29"
            textAnchor="middle"
            fill="#243B62"
            fontSize="10.5"
            fontFamily="Fraunces, serif"
            fontWeight="600"
          >
            12
          </text>
          <text
            x="93"
            y="63.5"
            textAnchor="middle"
            fill="#243B62"
            fontSize="10.5"
            fontFamily="Fraunces, serif"
            fontWeight="600"
          >
            3
          </text>
          <text
            x="60"
            y="98"
            textAnchor="middle"
            fill="#243B62"
            fontSize="10.5"
            fontFamily="Fraunces, serif"
            fontWeight="600"
          >
            6
          </text>
          <text
            x="27"
            y="63.5"
            textAnchor="middle"
            fill="#243B62"
            fontSize="10.5"
            fontFamily="Fraunces, serif"
            fontWeight="600"
          >
            9
          </text>

          {/* Hour hand */}
          <g style={{ transform: `rotate(${hourDeg}deg)`, transformOrigin: '60px 60px' }}>
            <line
              x1="60"
              y1="64"
              x2="60"
              y2="37"
              stroke="#243B62"
              strokeWidth="3.6"
              strokeLinecap="round"
            />
          </g>

          {/* Minute hand */}
          <g
            className="kal-clock-minute"
            style={{ ['--start-deg' as string]: `${minuteDeg}deg` }}
          >
            <line
              x1="60"
              y1="66"
              x2="60"
              y2="24"
              stroke="#243B62"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </g>

          {/* Coral sweep second hand */}
          <g
            className="kal-clock-second"
            style={{ ['--start-deg' as string]: `${secondDeg}deg` }}
          >
            <line
              x1="60"
              y1="72"
              x2="60"
              y2="19"
              stroke="#E65B62"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
            <circle cx="60" cy="69" r="1.8" fill="#E65B62" />
          </g>

          {/* Brass center pin */}
          <circle cx="60" cy="60" r="3.8" fill="#B9893E" stroke="#243B62" strokeWidth="1" />
          <circle cx="59" cy="59" r="1.1" fill="#FFF3D6" />
        </svg>
      </div>
    </div>
  );
};

/**
 * Handcrafted leather hostel wallet with a partially peeking ₹500 Indian currency note.
 */
export const RupeeWalletProp: React.FC<PropBaseProps> = ({ className = '', style }) => {
  return (
    <div
      aria-hidden="true"
      className={`relative select-none pointer-events-none ${className}`}
      style={style}
    >
      {/* ₹500 Currency Note peeking out of wallet */}
      <div
        className="relative ml-4 h-20 w-44 rounded-[3px] border border-[#5D6659]/55 overflow-hidden"
        style={{
          background:
            'linear-gradient(135deg, #c9cab8 0%, #aeb39d 54%, #9da38d 100%)',
          boxShadow: '0 6px 14px -4px rgba(18, 10, 4, 0.5)',
          transform: 'rotate(-7deg) translateY(20px)',
        }}
      >
        {/* Subtle stone-grey/olive Guilloche pattern */}
        <svg viewBox="0 0 176 80" className="absolute inset-0 h-full w-full opacity-35">
          <rect x="6" y="6" width="164" height="68" fill="none" stroke="#3E473B" strokeWidth="0.9" strokeDasharray="3 2" />
          <circle cx="48" cy="40" r="22" fill="none" stroke="#535D4F" strokeWidth="0.9" />
          <circle cx="48" cy="40" r="16" fill="none" stroke="#535D4F" strokeWidth="0.7" />
          <path d="M98 16 Q130 28 164 16 M98 30 Q130 42 164 30" fill="none" stroke="#4D5748" strokeWidth="0.8" />
          {/* Security thread */}
          <line x1="112" y1="0" x2="112" y2="80" stroke="#6E8275" strokeWidth="2.5" strokeDasharray="6 4" opacity="0.75" />
        </svg>

        {/* Clean HTML numeral (no baked-in illustration text) */}
        <div className="relative z-10 flex items-start justify-between px-3 pt-2 text-[#2E382D]">
          <span className="font-mono-tabular text-[10px] font-semibold tracking-wider opacity-75">
            INR · 07D
          </span>
          <span className="font-mono-tabular text-lg font-semibold leading-none tracking-tight">
            ₹500
          </span>
        </div>
        <div className="relative z-10 px-3 pt-1">
          <span className="font-display text-[11px] italic text-[#384236]/80">
            Hostel budget
          </span>
        </div>
      </div>

      {/* Worn brown stitched leather wallet body */}
      <div
        className="relative h-24 w-48 rounded-[6px] border border-[#2D1A10]"
        style={{
          background:
            'linear-gradient(155deg, #6E472D 0%, #52331E 58%, #3B2212 100%)',
          boxShadow: 'var(--shadow-prop)',
        }}
      >
        {/* Inner leather stitching */}
        <div
          className="absolute inset-2 rounded-[4px]"
          style={{
            border: '1px dashed rgba(244, 216, 174, 0.34)',
          }}
        />
        {/* Leather fold pocket highlight */}
        <div
          className="absolute inset-x-0 top-0 h-5 rounded-t-[6px]"
          style={{
            background:
              'linear-gradient(180deg, rgba(255,220,175,0.14) 0%, transparent 100%)',
          }}
        />
        {/* Embossed tiny seam snap button */}
        <div
          className="absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 rounded-full border border-[#2C180B]"
          style={{
            background:
              'radial-gradient(circle at 35% 30%, #d4ae67 0%, #8f672b 75%)',
            boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.3), 0 2px 3px rgba(0,0,0,0.45)',
          }}
        />
      </div>
    </div>
  );
};

/**
 * Torn handwritten 7-day calendar sheet pinned gently to the wooden desk.
 */
export const SevenDayCalendarProp: React.FC<PropBaseProps> = ({ className = '', style }) => {
  return (
    <div
      aria-hidden="true"
      className={`relative select-none pointer-events-none ${className}`}
      style={style}
    >
      {/* Tiny masking tape holding top edge */}
      <div className="kal-washi-tape absolute -top-2.5 left-1/2 z-20 h-4 w-12 -translate-x-1/2 -rotate-2 rounded-[1px]" />

      <div
        className="kal-paper-surface kal-paper-grain kal-torn-top relative w-44 rounded-b-[3px] px-3.5 pb-3 pt-4 border border-[#795B43]/30"
        style={{ boxShadow: 'var(--shadow-paper-slip)' }}
      >
        <div className="mb-2 flex items-baseline justify-between border-b border-[#243B62]/20 pb-1">
          <span className="font-display text-xs font-semibold tracking-tight text-[#243B62]">
            Seven Days
          </span>
          <span className="font-mono-tabular text-[10px] text-[#243B62]/65">
            01—07
          </span>
        </div>

        <div className="grid grid-cols-7 gap-0.5 text-center">
          {WEEK_DAYS.map((d) => (
            <div key={d.day} className="flex flex-col items-center">
              <span className="text-[8px] font-medium text-[#243B62]/55">{d.short[0]}</span>
              <span
                className={`mt-0.5 font-mono-tabular text-[11px] font-semibold leading-5 w-5 h-5 flex items-center justify-center rounded-full ${
                  d.day === 1
                    ? 'border-[1.6px] border-[#E65B62] text-[#E65B62]'
                    : d.day === 7
                    ? 'text-[#7655A5]'
                    : 'text-[#243B62]'
                }`}
              >
                {d.day}
              </span>
            </div>
          ))}
        </div>

        {/* Tiny ink annotations */}
        <div className="mt-2.5 flex items-center justify-between text-[9.5px] font-display italic text-[#243B62]/70">
          <span>d.5 exam</span>
          <span className="text-[#E65B62]/85">d.7 rent due</span>
        </div>
      </div>
    </div>
  );
};

/**
 * Angled wooden marigold hostel pencil with eraser and graphite tip.
 */
export const WoodenPencilProp: React.FC<PropBaseProps> = ({ className = '', style }) => {
  return (
    <div
      aria-hidden="true"
      className={`select-none pointer-events-none ${className}`}
      style={style}
    >
      <svg
        viewBox="0 0 280 28"
        className="w-full h-auto"
        style={{ filter: 'drop-shadow(0 9px 10px rgba(20, 10, 4, 0.48))' }}
      >
        {/* Eraser */}
        <rect x="4" y="6" width="16" height="16" rx="4" fill="#E39798" />
        <rect x="4" y="6" width="16" height="5" rx="2" fill="#F0B5B6" opacity="0.7" />
        {/* Brass ferrule */}
        <rect x="17" y="5.5" width="19" height="17" rx="1" fill="url(#ferruleGrad)" />
        <line x1="22" y1="5.5" x2="22" y2="22.5" stroke="#5E461F" strokeWidth="0.9" />
        <line x1="30" y1="5.5" x2="30" y2="22.5" stroke="#5E461F" strokeWidth="0.9" />
        {/* Hexagonal pencil body in marigold */}
        <rect x="36" y="6" width="198" height="5.2" fill="#F8BC48" />
        <rect x="36" y="11.2" width="198" height="5.6" fill="#F4A51C" />
        <rect x="36" y="16.8" width="198" height="5.2" fill="#C9800A" />
        {/* Sharpened wood cone */}
        <polygon points="234,6 274,14 234,22" fill="#E4C191" />
        <polygon points="234,11.5 274,14 234,16.5" fill="#D5AD7A" opacity="0.65" />
        {/* Graphite tip */}
        <polygon points="262,11.6 274,14 262,16.4" fill="#2E323A" />
        <defs>
          <linearGradient id="ferruleGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#EAD08A" />
            <stop offset="50%" stopColor="#B88E40" />
            <stop offset="100%" stopColor="#7A5A20" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
};

/**
 * Tiny brass pushpin / tack used for red-thread attachment points.
 */
export const BrassPin: React.FC<{ color?: 'coral' | 'brass'; className?: string }> = ({
  color = 'coral',
  className = '',
}) => {
  const bg =
    color === 'coral'
      ? 'radial-gradient(circle at 35% 32%, #f48c91 0%, #e65b62 48%, #8c262c 100%)'
      : 'radial-gradient(circle at 35% 32%, #f0d388 0%, #c6973f 55%, #6d4c17 100%)';
  return (
    <span
      aria-hidden="true"
      className={`inline-block rounded-full border border-black/25 ${className}`}
      style={{
        width: '12px',
        height: '12px',
        background: bg,
        boxShadow: '0 2px 4px rgba(18, 10, 4, 0.5), inset 0 1px 1px rgba(255,255,255,0.45)',
      }}
    />
  );
};

/**
 * Loose decorative paper-cutout puzzle blocks scattered naturally on the title desk.
 */
export const LoosePaperBlocksProp: React.FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <div aria-hidden="true" className={`pointer-events-none select-none ${className}`}>
      {/* Coral 1x1 block */}
      <div
        className="kal-float-gentle absolute bottom-[14%] right-[16%] h-12 w-12 rounded-[3px] border border-[#8C262C]/35"
        style={{
          ['--kal-rot' as string]: '12deg',
          backgroundColor: 'var(--kal-coral)',
          boxShadow: 'var(--shadow-block)',
        }}
      >
        <div className="absolute inset-1.5 rounded-[2px] border border-dashed border-[#FAF1DF]/45" />
      </div>

      {/* Marigold 2-cell domino */}
      <div
        className="kal-float-alt absolute bottom-[23%] right-[6%] flex h-11 w-[88px] rounded-[3px] border border-[#965F05]/35"
        style={{
          ['--kal-rot' as string]: '-9deg',
          backgroundColor: 'var(--kal-marigold)',
          boxShadow: 'var(--shadow-block)',
        }}
      >
        <div className="w-1/2 border-r border-dashed border-[#243B62]/25" />
        <div className="w-1/2" />
      </div>

      {/* Leaf green 2-cell block near top-left edge */}
      <div
        className="kal-float-alt absolute bottom-[40%] left-[7%] flex h-20 w-10 flex-col rounded-[3px] border border-[#3F592E]/40"
        style={{
          ['--kal-rot' as string]: '-14deg',
          backgroundColor: 'var(--kal-green)',
          boxShadow: 'var(--shadow-block)',
        }}
      >
        <div className="h-1/2 border-b border-dashed border-[#FAF1DF]/40" />
        <div className="h-1/2" />
      </div>

      {/* Muted purple L-tromino */}
      <div
        className="kal-float-gentle absolute bottom-[7%] right-[24%] grid grid-cols-2 grid-rows-2 gap-0"
        style={{
          ['--kal-rot' as string]: '-6deg',
          width: '68px',
          height: '68px',
          filter: 'drop-shadow(0 8px 12px rgba(20, 11, 5, 0.42))',
        }}
      >
        <div className="rounded-tl-[3px] border-t border-l border-r border-[#3B255E]/40 bg-[#7655A5]" />
        <div />
        <div className="rounded-bl-[3px] border-l border-b border-[#3B255E]/40 bg-[#7655A5]" />
        <div className="rounded-r-[3px] border-t border-r border-b border-[#3B255E]/40 bg-[#7655A5]" />
      </div>
    </div>
  );
};
