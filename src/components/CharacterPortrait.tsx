import React from 'react';
import { CharacterId } from '../types/game';

interface CharacterPortraitProps {
  character: CharacterId;
  size?: number;
  className?: string;
}

/**
 * Hand-drawn editorial hostel sketchbook ink portraits for Ravi and Meera.
 */
export const CharacterPortrait: React.FC<CharacterPortraitProps> = ({
  character,
  size = 44,
  className = '',
}) => {
  if (character === 'ravi') {
    return (
      <div
        aria-hidden="true"
        className={`relative shrink-0 overflow-hidden rounded-full border border-[#243B62]/35 bg-[#E6EBD9] ${className}`}
        style={{ width: size, height: size, boxShadow: 'inset 0 1px 2px rgba(36,59,98,0.12)' }}
      >
        <svg viewBox="0 0 64 64" className="h-full w-full" fill="none">
          {/* Warm olive shirt shoulders */}
          <path d="M12 64 C14 48, 22 44, 32 44 C42 44, 50 48, 52 64" fill="#71965B" opacity="0.88" />
          {/* Neck & head */}
          <rect x="27" y="38" width="10" height="9" rx="3" fill="#D9B48F" />
          <ellipse cx="32" cy="29" rx="12" ry="13.5" fill="#E3C19E" stroke="#243B62" strokeWidth="1.6" />
          {/* Tousled curly hostel hair */}
          <path
            d="M19 26 C18 14, 28 10, 36 12 C43 13, 47 19, 45 27 C43 22, 39 19, 34 20 C29 19, 23 21, 19 26 Z"
            fill="#243B62"
          />
          {/* Eyes & warm grin */}
          <circle cx="27.5" cy="29" r="1.4" fill="#243B62" />
          <circle cx="36.5" cy="29" r="1.4" fill="#243B62" />
          <path d="M27.5 34.5 Q32 38 36.5 34.5" stroke="#243B62" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`relative shrink-0 overflow-hidden rounded-full border border-[#243B62]/35 bg-[#EBE3F3] ${className}`}
      style={{ width: size, height: size, boxShadow: 'inset 0 1px 2px rgba(36,59,98,0.12)' }}
    >
      <svg viewBox="0 0 64 64" className="h-full w-full" fill="none">
        {/* Muted purple kurta shoulders */}
        <path d="M12 64 C14 48, 22 44, 32 44 C42 44, 50 48, 52 64" fill="#7655A5" opacity="0.88" />
        {/* Hair behind shoulders */}
        <path d="M17 30 C16 14, 48 14, 47 30 L48 48 C44 45, 20 45, 16 48 Z" fill="#243B62" />
        {/* Neck & face */}
        <rect x="27" y="38" width="10" height="9" rx="3" fill="#DDB996" />
        <ellipse cx="32" cy="29" rx="11.5" ry="13" fill="#E8C7A5" stroke="#243B62" strokeWidth="1.6" />
        {/* Side-parted hair bang */}
        <path d="M20 26 C22 16, 40 16, 44 25 C38 21, 29 20, 20 26 Z" fill="#243B62" />
        {/* Round wire glasses */}
        <circle cx="27" cy="29" r="3.6" stroke="#243B62" strokeWidth="1.2" fill="rgba(255,255,255,0.22)" />
        <circle cx="37" cy="29" r="3.6" stroke="#243B62" strokeWidth="1.2" fill="rgba(255,255,255,0.22)" />
        <line x1="30.6" y1="29" x2="33.4" y2="29" stroke="#243B62" strokeWidth="1.2" />
        <circle cx="27" cy="29" r="1.2" fill="#243B62" />
        <circle cx="37" cy="29" r="1.2" fill="#243B62" />
        {/* Calm observant smile */}
        <path d="M28.5 35.2 Q32 37.2 35.5 35.2" stroke="#243B62" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    </div>
  );
};
