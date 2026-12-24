import { useState } from 'react';
import type { DesignProject } from '../types/portfolio';
import { BrandLogo24 } from './BrandLogo24';

interface DesignArtworkVisualProps {
  design: DesignProject;
  className?: string;
}

export function DesignArtworkVisual({ design, className = '' }: DesignArtworkVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (design.imageUrl && !imgFailed) {
    const objectFitClass = /\bobject-(cover|contain|fill|none|scale-down)\b/.test(className)
      ? ''
      : 'object-cover';
    return (
      <img
        src={design.imageUrl}
        alt={design.title}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setImgFailed(true)}
        className={`h-full w-full ${objectFitClass} ${className}`.trim()}
      />
    );
  }

  // Plain black-and-white monochrome box visual for Works slots without uploaded assets yet
  if (design.artworkPreset === 'svg-monochrome' || design.isMonochromeBox) {
    return (
      <div
        role="img"
        aria-label={design.title}
        className={`relative flex h-full w-full items-center justify-center bg-[#09090B] ${className}`.trim()}
      >
        <div className="pointer-events-none flex h-[52%] w-[62%] items-center justify-center bg-[#141418]">
          <div className="h-[54%] w-[58%] bg-white/95" />
        </div>
      </div>
    );
  }

  // Bespoke inline architectural exhibition compositions featuring the main Creative 24 logo
  if (design.artworkPreset === 'svg-logo' || design.artworkPreset === 'svg-typography') {
    return (
      <div
        role="img"
        aria-label={design.title}
        className={`relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-[#061426] ${className}`.trim()}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 44%, rgba(53, 185, 255, 0.28) 0%, rgba(8, 123, 203, 0.14) 45%, #061426 85%)',
          }}
        />
        <div className="relative z-10 flex flex-col items-center">
          <div className="flex h-44 w-44 items-center justify-center rounded-3xl border border-[#35B9FF]/35 bg-[#081C36]/80 p-6 shadow-xl">
            <BrandLogo24 alt="" className="h-28 w-auto" />
          </div>
          <span className="mt-6 font-mono text-[11px] font-semibold tracking-[0.28em] uppercase text-[#A5DFFF]">
            {design.artworkPreset === 'svg-logo'
              ? 'MARK & MONOGRAM SYSTEM'
              : 'WE CREATE · YOU IMAGINE'}
          </span>
        </div>
      </div>
    );
  }

  if (design.artworkPreset === 'svg-poster') {
    return (
      <svg
        viewBox="0 0 500 500"
        className={`h-full w-full bg-[#061426] ${className}`}
        role="img"
        aria-label={design.title}
      >
        <defs>
          <radialGradient id="posterGlow" cx="50%" cy="38%" r="52%">
            <stop offset="0%" stopColor="#35B9FF" stopOpacity="0.85" />
            <stop offset="45%" stopColor="#087BCB" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#061426" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="500" height="500" fill="#061426" />
        <circle cx="250" cy="185" r="175" fill="url(#posterGlow)" />
        <polygon
          points="250,55 375,295 125,295"
          fill="none"
          stroke="#A5DFFF"
          strokeWidth="2"
        />
        <polygon
          points="250,98 338,268 162,268"
          fill="#061426"
          fillOpacity="0.72"
          stroke="#35B9FF"
          strokeWidth="1.5"
        />
        <line x1="70" y1="322" x2="430" y2="322" stroke="#103B70" strokeWidth="2" />
        <text
          x="250"
          y="356"
          textAnchor="middle"
          fill="#F5FAFF"
          fontSize="17"
          fontWeight="700"
          letterSpacing="5"
          fontFamily="Bricolage Grotesque, sans-serif"
        >
          CINEMATIC EDITION
        </text>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 600 450"
      className={`h-full w-full bg-[#061426] ${className}`}
      role="img"
      aria-label={design.title}
    >
      <rect width="600" height="450" fill="#061426" />
      <rect x="44" y="44" width="512" height="362" rx="18" fill="#103B70" fillOpacity="0.28" stroke="#35B9FF" strokeOpacity="0.35" />
      <rect x="84" y="96" width="190" height="258" rx="12" fill="#087BCB" fillOpacity="0.35" stroke="#35B9FF" />
      <circle cx="179" cy="225" r="52" fill="#35B9FF" fillOpacity="0.25" stroke="#A5DFFF" strokeWidth="2" />
      <rect x="308" y="96" width="208" height="118" rx="10" fill="#103B70" stroke="#A5DFFF" strokeOpacity="0.4" />
      <rect x="308" y="236" width="208" height="118" rx="10" fill="#061426" stroke="#35B9FF" strokeOpacity="0.5" />
      <text
        x="412"
        y="162"
        textAnchor="middle"
        fill="#F5FAFF"
        fontSize="28"
        fontWeight="800"
        fontFamily="Bricolage Grotesque, sans-serif"
      >
        24 CS
      </text>
      <text
        x="412"
        y="300"
        textAnchor="middle"
        fill="#35B9FF"
        fontSize="13"
        letterSpacing="4"
        fontFamily="JetBrains Mono, monospace"
      >
        VISUAL SYSTEM
      </text>
    </svg>
  );
}
