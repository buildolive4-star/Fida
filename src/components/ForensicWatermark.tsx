import React, { useEffect, useState } from 'react';

interface ForensicWatermarkProps {
  text?: string;
  compact?: boolean;
}

const DRIFT_POSITIONS: { top: string; left: string }[] = [
  { top: '13%', left: '7%' },
  { top: '15%', left: '52%' },
  { top: '36%', left: '14%' },
  { top: '42%', left: '48%' },
  { top: '66%', left: '9%' },
  { top: '64%', left: '46%' },
  { top: '25%', left: '30%' },
  { top: '52%', left: '24%' },
];

function getClockLabel(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

/**
 * Moving Forensic Student Watermark (Anti-Camera-Recording & Anti-Crop)
 * Continuously drifts the authenticated student's ID, Name, and Phone across
 * random positions over the video frame alongside a subtle diagonal ghost stamp.
 */
export const ForensicWatermark: React.FC<ForensicWatermarkProps> = ({ text, compact = false }) => {
  const [posIndex, setPosIndex] = useState<number>(() =>
    Math.floor(Math.random() * DRIFT_POSITIONS.length)
  );
  const [clock, setClock] = useState<string>(getClockLabel);

  useEffect(() => {
    if (!text) return;
    const interval = window.setInterval(() => {
      setPosIndex((prev) => {
        let next = Math.floor(Math.random() * DRIFT_POSITIONS.length);
        if (next === prev) next = (prev + 1) % DRIFT_POSITIONS.length;
        return next;
      });
      setClock(getClockLabel());
    }, 7500);
    return () => window.clearInterval(interval);
  }, [text]);

  if (!text) return null;

  const pos = DRIFT_POSITIONS[posIndex] || DRIFT_POSITIONS[0];

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute inset-0 z-25 overflow-hidden"
    >
      {/* Subtle non-croppable center diagonal ghost stamp */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div
          className={`-rotate-12 font-mono font-bold tracking-[0.14em] text-white/[0.13] whitespace-nowrap drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)] ${
            compact ? 'text-[11px] sm:text-xs' : 'text-xs sm:text-sm md:text-base'
          }`}
        >
          {text}
        </div>
      </div>

      {/* Moving Forensic Pill */}
      <div
        style={{ top: pos.top, left: pos.left }}
        className="absolute max-w-[82%] px-2.5 py-1 rounded-md bg-black/45 border border-white/15 text-[9.5px] sm:text-[10.5px] font-mono text-white/75 tracking-wide whitespace-nowrap truncate shadow-md transition-all duration-1000 ease-in-out"
      >
        {text} · {clock}
      </div>
    </div>
  );
};
