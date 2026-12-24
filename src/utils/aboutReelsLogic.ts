export interface AboutReelItem {
  id: string;
  indexLabel: string;
  title: string;
  category: string;
  description: string;
  videoUrl: string;
}

export const ABOUT_REELS: AboutReelItem[] = [
  {
    id: 'about-reel-real-estate',
    indexLabel: '01',
    title: 'Architectural Real Estate Cut',
    category: 'Commercial & Real Estate',
    description:
      'Turning raw architectural walkthrough and aerial footage into a sharp, beat-driven property showcase.',
    videoUrl:
      '/assets/aistudio/Real_Estate___Business___Commercial___It_may_be_any_edit_we_turn_raw_clips_into__-_Dm_for_perso_43ed80ba.mp4',
  },
  {
    id: 'about-reel-porsche-911',
    indexLabel: '02',
    title: 'Porsche 911 GT3 RS',
    category: 'Automotive Reel',
    description:
      'High-impact speed ramps, carbon-fiber macro cuts, and rhythmic kinetic typography in vertical 9:16 framing.',
    videoUrl:
      '/assets/aistudio/Porsche_911____For_any_professional_edits__DM_or_contact_us__Email_ID-_krevoxofficial_gmail.co_e4db4fe8.mp4',
  },
  {
    id: 'about-reel-bmw-m4',
    indexLabel: '03',
    title: 'BMW M4 Competition',
    category: 'Motion & Automotive Edit',
    description:
      'Spinning emblem transitions, motion-tracked speed cuts, and aggressive bass-synced pacing.',
    videoUrl:
      '/assets/aistudio/BMW_M4_Competition_edit____-_KREVOXedits___For_work-_DM_me_or_email-__Email-_krevoxofficial_73d75c7f.mp4',
  },
  {
    id: 'about-reel-celebration',
    indexLabel: '04',
    title: 'Engagement Celebration Film',
    category: 'Event & Highlight Reel',
    description:
      'Warm cinematic glow transitions, emotional narrative pacing, and intimate handheld portrait moments.',
    videoUrl: '/assets/aistudio/download_0dc2d086.mp4',
  },
];

export interface AboutReelCardFrame {
  index: number;
  opacity: number;
  translateYPercent: number;
  scale: number;
  zIndex: number;
  isActive: boolean;
}

export interface AboutReelSequenceState {
  activeIndex: number;
  totalCount: number;
  counterLabel: string;
  cards: AboutReelCardFrame[];
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Computes continuous one-after-one vertical reel transitions across scroll progress [0..1].
 * Allocates an intro rest [0..0.08] on Reel 01, balanced transition + center dwell segments
 * across [0.08..0.88], and a generous tail hold [0.88..1] on the final reel so the page never
 * skips past later reels into the next section.
 */
export function computeAboutReelSequence(
  progress: number,
  totalCount: number = ABOUT_REELS.length,
): AboutReelSequenceState {
  const safeTotal = Math.max(1, totalCount);
  const clampedP = clamp(Number.isFinite(progress) ? progress : 0, 0, 1);

  const headHold = 0.08;
  const tailHold = 0.12;
  const span = 1 - headHold - tailHold; // 0.80 active travel across (safeTotal - 1) steps

  let continuousIndex = 0;
  if (safeTotal > 1) {
    if (clampedP <= headHold) {
      continuousIndex = 0;
    } else if (clampedP >= 1 - tailHold) {
      continuousIndex = safeTotal - 1;
    } else {
      const normalizedSpan = (clampedP - headHold) / span;
      const rawPos = normalizedSpan * (safeTotal - 1);
      const base = Math.min(safeTotal - 2, Math.floor(rawPos));
      const frac = rawPos - base;

      // Brief centered dwell at each stop (first 16% and last 16% of step) + smooth glide across middle 68%
      let easedFrac = 0;
      if (frac <= 0.16) {
        easedFrac = 0;
      } else if (frac >= 0.84) {
        easedFrac = 1;
      } else {
        const t = (frac - 0.16) / 0.68;
        easedFrac = t * t * (3 - 2 * t);
      }

      continuousIndex = Math.min(safeTotal - 1, base + easedFrac);
    }
  }

  const activeIndex = clamp(Math.round(continuousIndex), 0, safeTotal - 1);

  const cards: AboutReelCardFrame[] = [];
  for (let i = 0; i < safeTotal; i++) {
    const delta = i - continuousIndex; // >0 means upcoming below, <0 means scrolled past above
    const absDelta = Math.abs(delta);
    const translateYPercent = clamp(delta * 108, -115, 115);
    const scale = clamp(1 - absDelta * 0.14, 0.78, 1);
    const opacity = absDelta >= 1.05 ? 0 : clamp(1 - absDelta * 1.18, 0, 1);
    const zIndex = Math.round(30 - absDelta * 10);

    cards.push({
      index: i,
      opacity,
      translateYPercent,
      scale,
      zIndex,
      isActive: i === activeIndex,
    });
  }

  const currentLabel = String(activeIndex + 1).padStart(2, '0');
  const totalLabel = String(safeTotal).padStart(2, '0');

  return {
    activeIndex,
    totalCount: safeTotal,
    counterLabel: `${currentLabel} / ${totalLabel}`,
    cards,
  };
}
