import { memo } from 'react';

interface ChooMascotProps {
  size?: number;
  mood?: 'happy' | 'wave' | 'sleepy' | 'ticket';
  className?: string;
  label?: string;
}

/**
 * Choo — HackStation's adorable tiny night-express conductor mascot.
 * Strictly Black, Railway Yellow (#FFD400), and Crisp White SVG.
 */
export const ChooMascot = memo(function ChooMascot({
  size = 56,
  mood = 'happy',
  className = '',
  label = 'Choo the HackStation conductor mascot',
}: ChooMascotProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 88 88"
      fill="none"
      className={`shrink-0 select-none ${className}`}
      role="img"
      aria-label={label}
    >
      {/* Gentle floating steam puffs */}
      <g className="hs-puff" fill="#FFFFFF" opacity="0.85">
        <circle cx="24" cy="18" r="4.5" />
        <circle cx="31" cy="13" r="3.5" />
        <circle cx="38" cy="10" r="2.2" />
      </g>

      {/* Conductor's chimney hat */}
      <rect x="20" y="24" width="12" height="10" rx="2" fill="#FFD400" stroke="#0A0A0A" strokeWidth="2" />
      <rect x="18" y="21" width="16" height="4.5" rx="2" fill="#FFFFFF" stroke="#0A0A0A" strokeWidth="1.8" />

      {/* Cute rounded conductor cap sitting on cab */}
      <path d="M36 28 C36 18 68 18 68 28 Z" fill="#1C1C1C" stroke="#FFD400" strokeWidth="2" />
      <rect x="33" y="26" width="38" height="6" rx="3" fill="#FFD400" />
      <circle cx="52" cy="22" r="2.5" fill="#FFD400" />

      {/* Main chubby locomotive body */}
      <rect x="16" y="34" width="56" height="32" rx="14" fill="#FFD400" stroke="#0A0A0A" strokeWidth="2.5" />

      {/* Soft glossy highlight */}
      <path d="M26 40 C30 37 38 37 42 38" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.65" />

      {/* Inner face plate */}
      <rect x="23" y="40" width="42" height="20" rx="10" fill="#141414" />

      {/* Adorable eyes based on mood */}
      {mood === 'sleepy' ? (
        <g stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round">
          <path d="M31 49 Q34 52 37 49" />
          <path d="M51 49 Q54 52 57 49" />
        </g>
      ) : (
        <g>
          <circle cx="34" cy="48.5" r="3.2" fill="#FFFFFF" />
          <circle cx="35" cy="47.5" r="1.2" fill="#0A0A0A" />
          <circle cx="54" cy="48.5" r="3.2" fill="#FFFFFF" />
          <circle cx="55" cy="47.5" r="1.2" fill="#0A0A0A" />
          {/* Tiny sparkle dots */}
          <circle cx="33" cy="47.2" r="0.9" fill="#FFFFFF" />
          <circle cx="53" cy="47.2" r="0.9" fill="#FFFFFF" />
        </g>
      )}

      {/* Happy warm yellow cheek blushes */}
      <ellipse cx="28.5" cy="53" rx="2.8" ry="1.6" fill="#FFD400" opacity="0.55" />
      <ellipse cx="59.5" cy="53" rx="2.8" ry="1.6" fill="#FFD400" opacity="0.55" />

      {/* Cute little smile */}
      <path
        d="M40.5 53.5 Q44 57 47.5 53.5"
        stroke="#FFD400"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />

      {/* Tiny waving hand or golden ticket */}
      {mood === 'wave' && (
        <g className="hs-wave">
          <rect x="69" y="42" width="11" height="7" rx="3.5" fill="#FFFFFF" stroke="#0A0A0A" strokeWidth="1.8" transform="rotate(-24 69 42)" />
        </g>
      )}
      {mood === 'ticket' && (
        <g transform="translate(62,48) rotate(-14)">
          <rect x="0" y="0" width="20" height="12" rx="2" fill="#FFFFFF" stroke="#0A0A0A" strokeWidth="1.8" />
          <line x1="5" y1="0" x2="5" y2="12" stroke="#FFD400" strokeWidth="1.5" strokeDasharray="2 1.5" />
          <rect x="8" y="4" width="8" height="2" fill="#0A0A0A" />
          <rect x="8" y="7.5" width="5" height="1.5" fill="#0A0A0A" />
        </g>
      )}

      {/* Chubby round wheels */}
      <g>
        <circle cx="29" cy="69" r="7" fill="#1C1C1C" stroke="#FFFFFF" strokeWidth="2.2" />
        <circle cx="29" cy="69" r="2.2" fill="#FFD400" />
        <circle cx="44" cy="69" r="7" fill="#1C1C1C" stroke="#FFFFFF" strokeWidth="2.2" />
        <circle cx="44" cy="69" r="2.2" fill="#FFD400" />
        <circle cx="59" cy="69" r="7" fill="#1C1C1C" stroke="#FFFFFF" strokeWidth="2.2" />
        <circle cx="59" cy="69" r="2.2" fill="#FFD400" />
      </g>

      {/* Track line */}
      <line x1="12" y1="78" x2="76" y2="78" stroke="#FFD400" strokeWidth="2" strokeLinecap="round" strokeDasharray="5 4" />
    </svg>
  );
});
