import React, { useState } from 'react';

interface DeskEnvironmentProps {
  children: React.ReactNode;
  sunlightEnabled?: boolean;
  transparent?: boolean;
  className?: string;
}

const WOOD_TEXTURE_URL = '/src/assets/images/hostel_desk_wood_1797921894296.jpg';

const DUST_SPECKS = [
  { top: '14%', left: '18%', size: 3, delay: '0s', duration: '15s' },
  { top: '26%', left: '34%', size: 2.5, delay: '-4s', duration: '18s' },
  { top: '38%', left: '22%', size: 2, delay: '-7s', duration: '14s' },
  { top: '19%', left: '54%', size: 3, delay: '-2s', duration: '21s' },
  { top: '48%', left: '46%', size: 2, delay: '-9s', duration: '17s' },
  { top: '62%', left: '62%', size: 2.5, delay: '-5s', duration: '19s' },
];

export const DeskEnvironment: React.FC<DeskEnvironmentProps> = ({
  children,
  sunlightEnabled = true,
  transparent = false,
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (transparent) {
    return (
      <div className={`relative z-10 min-h-screen min-h-[100dvh] w-full flex flex-col pointer-events-none ${className}`}>
        {children}
      </div>
    );
  }

  return (
    <div
      className={`kal-desk ${sunlightEnabled ? '' : 'kal-sunlight-paused'} ${className}`}
    >
      {/* Real wooden hostel tabletop image texture with graceful CSS woodgrain fallback */}
      {!imgFailed && (
        <img
          src={WOOD_TEXTURE_URL}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="kal-desk-texture"
          onError={() => setImgFailed(true)}
        />
      )}

      {/* Subtle chai-cup ring stain on lower-left wood */}
      <svg
        aria-hidden="true"
        className="pointer-events-none fixed left-[6%] top-[68%] z-[1] hidden h-28 w-28 opacity-20 md:block"
        viewBox="0 0 120 120"
        fill="none"
      >
        <circle
          cx="60"
          cy="60"
          r="42"
          stroke="#2A180D"
          strokeWidth="3.5"
          strokeDasharray="18 6 42 5 28 7 16 4"
        />
        <circle cx="62" cy="59" r="39" stroke="#3D2414" strokeWidth="1.5" opacity="0.7" />
        <ellipse cx="48" cy="40" rx="14" ry="5" fill="#2A180D" opacity="0.16" />
      </svg>

      {/* Soft cinematic vignette */}
      <div aria-hidden="true" className="kal-desk-vignette z-[1]" />

      {/* Afternoon hostel window shadow mullions */}
      <div aria-hidden="true" className="kal-window-shadow" />

      {/* Warm shifting sunlight beams */}
      {sunlightEnabled && (
        <div aria-hidden="true" className="kal-sunlight-layer">
          <div className="kal-sunlight-beam" />
          {DUST_SPECKS.map((speck, idx) => (
            <span
              key={idx}
              className="kal-dust-speck"
              style={{
                top: speck.top,
                left: speck.left,
                width: `${speck.size}px`,
                height: `${speck.size}px`,
                animationDelay: speck.delay,
                animationDuration: speck.duration,
              }}
            />
          ))}
        </div>
      )}

      {/* Interactive foreground scene */}
      <div className="relative z-10 min-h-screen min-h-[100dvh] w-full flex flex-col">
        {children}
      </div>
    </div>
  );
};
