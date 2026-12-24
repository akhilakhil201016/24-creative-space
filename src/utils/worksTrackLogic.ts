import type {
  BrandingWorkItem,
  DesignProject,
  LongVideoWorkItem,
  PosterWorkItem,
  VideoProject,
} from '../types/portfolio';
import { ABOUT_REELS, type AboutReelItem } from './aboutReelsLogic';

export const WORK_REEL_WORKS: readonly AboutReelItem[] = ABOUT_REELS;

export const UPLOADED_LONG_VIDEO_URL =
  '/assets/aistudio/Recording_2026-12-11_212521_ccdafd73.mp4';

export const SECOND_UPLOADED_LONG_VIDEO_URL =
  '/assets/aistudio/Recording_2026-12-11_213405_c3df96b7.mp4';

export const UPLOADED_LONG_AUDIO_URL =
  '/assets/aistudio/Recording_2026-12-11_213009_1.9320.19368_f46fa671.aac';

export function isAudioOnlyMedia(url?: string | null): boolean {
  if (!url) return false;
  return /\.(aac|mp3|wav|m4a|ogg|flac)(?:[?#].*)?$/i.test(url.trim());
}

export function formatMediaTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const whole = Math.floor(seconds);
  const mins = Math.floor(whole / 60);
  const secs = whole % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export const WORK_LONG_VIDEO_WORKS: readonly LongVideoWorkItem[] = [
  {
    id: 'long-growing-global-podcast',
    indexLabel: '01',
    title: 'Growing Global Podcast Edit',
    category: 'Cinematic Reels',
    duration: '01:23',
    thumbnailUrl: '/assets/aistudio/thumb_growing_global.jpg',
    videoUrl: SECOND_UPLOADED_LONG_VIDEO_URL,
    description: 'Podcast and commentary edit with kinetic graphics, overlays, and B-roll storytelling.',
  },
  {
    id: 'long-cafe-dialogue-cut',
    indexLabel: '02',
    title: 'Café Dialogue Cut',
    category: 'Short Films',
    duration: '00:13',
    thumbnailUrl: '/assets/aistudio/thumb_cafe_dialogue.jpg',
    videoUrl: UPLOADED_LONG_VIDEO_URL,
    description: 'Narrative dialogue film edit crafted with crisp shot-reverse-shot pacing.',
  },
  {
    id: 'long-studio-audio-recording',
    indexLabel: '03',
    title: 'Studio Recording — Audio Mix',
    category: 'Music Videos',
    duration: '02:08',
    thumbnailUrl: '/src/assets/images/poster_promo_prism_1796651026508.jpg',
    videoUrl: UPLOADED_LONG_AUDIO_URL,
    description: 'Studio recording mix uploaded for the long-form showcase.',
  },
  {
    id: 'long-brand-launch-promo',
    indexLabel: '04',
    title: 'Brand Launch Promo',
    category: 'Promotional Videos',
    duration: '01:05',
    thumbnailUrl: '/src/assets/images/poster_movie_eclipse_1796651026250.jpg',
    videoUrl: '',
    description: 'Widescreen launch sequence engineered for campaign reveals.',
  },
  {
    id: 'long-commercial-travel-study',
    indexLabel: '05',
    title: 'Commercial & Travel Study',
    category: 'Commercial Edits',
    duration: '01:52',
    thumbnailUrl: '/src/assets/images/video_thumb_shortfilm_1796651028037.jpg',
    videoUrl: '',
    description: 'Widescreen commercial film and moody color-grade study.',
  },
];

export function resolveLongVideoItems(
  videos?: VideoProject[],
): readonly LongVideoWorkItem[] {
  if (!videos || videos.length === 0) return WORK_LONG_VIDEO_WORKS;
  const landscape = videos.filter((v) => v.aspectVariant === 'landscape');
  if (landscape.length === 0) return WORK_LONG_VIDEO_WORKS;

  const mapped: LongVideoWorkItem[] = landscape.map((vid, idx) => ({
    id: vid.id,
    indexLabel: String(idx + 1).padStart(2, '0'),
    title: vid.title.replace(/\s*—\s*Slot\s*\d+$/i, ''),
    category: vid.category,
    duration: vid.duration,
    thumbnailUrl:
      vid.videoUrl === SECOND_UPLOADED_LONG_VIDEO_URL
        ? '/assets/aistudio/thumb_growing_global.jpg'
        : vid.videoUrl === UPLOADED_LONG_VIDEO_URL
          ? '/assets/aistudio/thumb_cafe_dialogue.jpg'
          : vid.thumbnailUrl,
    videoUrl: vid.videoUrl,
    description: vid.description,
  }));

  const hasFirst = mapped.some((item) => item.videoUrl === SECOND_UPLOADED_LONG_VIDEO_URL);
  const hasSecond = mapped.some((item) => item.videoUrl === UPLOADED_LONG_VIDEO_URL);
  const hasThird = mapped.some((item) => item.videoUrl === UPLOADED_LONG_AUDIO_URL);
  if (hasFirst && hasSecond && hasThird) {
    return mapped;
  }

  // Ensure all uploaded Long Video media items remain available even if an older portfolio.json was cached
  const pinned: LongVideoWorkItem[] = [];
  if (!hasFirst) pinned.push(WORK_LONG_VIDEO_WORKS[0]);
  if (!hasSecond) pinned.push(WORK_LONG_VIDEO_WORKS[1]);
  if (!hasThird) pinned.push(WORK_LONG_VIDEO_WORKS[2]);
  const remaining = mapped.filter(
    (item) => item.videoUrl !== '' || mapped.indexOf(item) >= pinned.length,
  );
  const merged = [...pinned, ...remaining].slice(
    0,
    Math.max(WORK_LONG_VIDEO_WORKS.length, mapped.length),
  );
  return merged.map((item, idx) => ({
    ...item,
    indexLabel: String(idx + 1).padStart(2, '0'),
  }));
}

export const WORK_POSTER_WORKS: readonly PosterWorkItem[] = [
  {
    id: 'poster-bauhaus-geometric',
    indexLabel: '01',
    title: 'Bauhaus Exhibition',
    category: 'Creative Compositions',
    imageUrl: '/assets/aistudio/shape_poster_2_3f47d7d9.png',
    description: 'Modular Bauhaus geometric shape and typography poster study.',
  },
  {
    id: 'poster-cubist-portrait',
    indexLabel: '02',
    title: 'Cubist Geometric Portrait',
    category: 'Creative Compositions',
    imageUrl: '/assets/aistudio/shape_poster_3_f3e837a7.png',
    description: 'Vibrant pop-cubist vector illustration built from bold intersecting planes.',
  },
  {
    id: 'poster-big-bang',
    indexLabel: '03',
    title: 'Big Bang Typography',
    category: 'Typography',
    imageUrl: '/assets/aistudio/shape_poster_8209a049.png',
    description: 'High-impact typographic poster pairing kinetic burst geometry with heavy display letterforms.',
  },
  {
    id: 'poster-project-orbital',
    indexLabel: '04',
    title: 'Project Orbital',
    category: 'Advertising Designs',
    imageUrl: '/assets/aistudio/game_poster_260da034.png',
    description: 'Key-art game launch poster set in an illustrated cyberpunk streetscape.',
  },
  {
    id: 'poster-my-earth',
    indexLabel: '05',
    title: 'My Earth',
    category: 'Movie Posters',
    imageUrl: '/assets/aistudio/poster_1_706444f3.png',
    description: 'Sci-fi theatrical feature poster compositing astronaut portraiture against lunar terrain.',
  },
  {
    id: 'poster-amazing-spiderman-2',
    indexLabel: '06',
    title: 'The Amazing Spider-Man 2',
    category: 'Photo Manipulation',
    imageUrl: '/assets/aistudio/movie_poster_4525ddfe.png',
    description: 'Split-reality cinematic key art poster blending dual suits over a Manhattan skyline.',
  },
];

export const WORK_BRANDING_WORKS: readonly BrandingWorkItem[] = [
  {
    id: 'brand-viva-juice-billboard',
    indexLabel: '01',
    title: 'Viva Juice Billboard',
    category: 'Advertising Designs',
    imageUrl: '/assets/aistudio/Screenshot_2026-12-11_211431_bcb7174b.png',
    description: 'High-impact highway billboard campaign for Viva Juice Strawberry Burst.',
  },
  {
    id: 'brand-bmw-m3-e30',
    indexLabel: '02',
    title: 'BMW M3 E30',
    category: 'Branding',
    imageUrl: '/assets/aistudio/Screenshot_2026-12-11_211510_eb4245da.png',
    description: 'Editorial automotive spec poster highlighting the classic BMW M3 E30.',
  },
  {
    id: 'brand-spicy-burger',
    indexLabel: '03',
    title: 'Spicy Burger',
    category: 'Advertising Designs',
    imageUrl: '/assets/aistudio/Screenshot_2026-12-11_211526_ed2212fc.png',
    description: 'Appetizing restaurant promotional poster for Spicy Burger.',
  },
  {
    id: 'brand-lune-coffee-matcha',
    indexLabel: '04',
    title: 'Lune Coffee Matcha',
    category: 'Promotional Posters',
    imageUrl: '/assets/aistudio/Screenshot_2026-12-11_211539_b117ee95.png',
    description: 'Fresh iced matcha beverage campaign poster for Lune Coffee.',
  },
  {
    id: 'brand-spicy-momos',
    indexLabel: '05',
    title: 'Spicy Momos',
    category: 'Advertising Designs',
    imageUrl: '/assets/aistudio/Screenshot_2026-12-11_211554_bb595f54.png',
    description: 'Diagonal typographic food promo poster for Spicy Momos.',
  },
  {
    id: 'brand-spicygami-chips',
    indexLabel: '06',
    title: 'Spicygami Chips',
    category: 'Branding',
    imageUrl: '/assets/aistudio/Screenshot_2026-12-11_211606_3202871b.png',
    description: 'Packaging showcase and brand promo poster for Spicygami Musala Chips.',
  },
  {
    id: 'brand-snack-and-chill',
    indexLabel: '07',
    title: 'Snack & Chill Combo',
    category: 'Promotional Posters',
    imageUrl: '/assets/aistudio/Screenshot_2026-12-11_211619_8cd383a4.png',
    description: 'Combo deal visual campaign featuring sandwich, momos, and beverage.',
  },
  {
    id: 'brand-fresh-sprite',
    indexLabel: '08',
    title: 'Fresh Sprite',
    category: 'Typography',
    imageUrl: '/assets/aistudio/Screenshot_2026-12-11_211413_edaa37ce.png',
    description: 'Layered kinetic beverage typography study for Fresh Sprite.',
  },
  {
    id: 'brand-silver-square-billboard',
    indexLabel: '09',
    title: 'Silver Square Billboard',
    category: 'Branding',
    imageUrl: '/assets/aistudio/Screenshot_2026-12-11_211446_83af4237.png',
    description: 'Street-level real estate branding billboard for Silver Square 3 BHK.',
  },
];

export const WORK_STAGE_CARDS: readonly DesignProject[] = [
  {
    id: 'work-poster',
    title: 'Poster',
    category: 'Movie Posters',
    year: '2026',
    description: `${WORK_POSTER_WORKS.length} curated poster works — exhibition, typography, gaming & film key art.`,
    imageUrl: '/assets/aistudio/movie_poster_4525ddfe.png',
    artworkPreset: 'svg-poster',
    layoutSize: 'tall',
    isTemplateSlot: false,
    hasPosterWorks: true,
  },
  {
    id: 'work-reels',
    title: 'Reels',
    category: 'Cinematic Posters',
    year: '2026',
    description: `${ABOUT_REELS.length} curated reel edits — real estate, automotive & event highlights.`,
    imageUrl: '',
    artworkPreset: 'prism',
    layoutSize: 'tall',
    isTemplateSlot: false,
    hasReelWorks: true,
  },
  {
    id: 'work-long-videos',
    title: 'Long Videos',
    category: 'Cinematic Posters',
    year: '2026',
    description: `${WORK_LONG_VIDEO_WORKS.length} curated long-form video edits — cinema reels, short films, music & commercial cuts.`,
    imageUrl: '/src/assets/images/video_thumb_cinematic_1796651025852.jpg',
    artworkPreset: 'eclipse',
    layoutSize: 'tall',
    isTemplateSlot: false,
    hasLongVideoWorks: true,
  },
  {
    id: 'work-branding',
    title: 'Branding',
    category: 'Branding',
    year: '2026',
    description: `${WORK_BRANDING_WORKS.length} curated branding works — outdoor billboards & campaign posters.`,
    imageUrl: '/assets/aistudio/Screenshot_2026-12-11_211431_bcb7174b.png',
    artworkPreset: 'svg-branding',
    layoutSize: 'tall',
    isTemplateSlot: false,
    isMonochromeBox: false,
    hasBrandingWorks: true,
  },
];

export interface WorksTrackMetrics {
  cardCount: number;
  cardWidth: number;
  gap: number;
  trackWidth: number;
  startX: number;
  endX: number;
  currentX: number;
  progress: number;
}

/**
 * Computes pure left-to-right horizontal scroll coordinates for the Works cards.
 * At progress = 0, the track is anchored off-left so cards enter one by one from the left side
 * (Branding -> Long Videos -> Reels -> Poster). As scroll progress advances 0 -> 1,
 * currentX increases monotonically, sweeping the cards from left to right across the screen.
 */
export function computeWorksTrackLayout(
  scrollProgress: number,
  viewportWidth: number,
  cardCount = WORK_STAGE_CARDS.length,
): WorksTrackMetrics {
  const vw = Math.max(viewportWidth, 320);
  const clamped = Math.min(Math.max(scrollProgress, 0), 1);

  const isDesktop = vw >= 1024;
  const isTablet = vw >= 640 && vw < 1024;

  const cardWidth = isDesktop ? 420 : isTablet ? 340 : 272;
  const gap = isDesktop ? 32 : isTablet ? 24 : 18;
  const count = Math.max(cardCount, 1);
  const trackWidth = count * cardWidth + Math.max(0, count - 1) * gap;

  const startX = isDesktop
    ? Math.round(vw * 0.56 - trackWidth)
    : Math.round(vw * 0.5 - trackWidth + cardWidth * 0.5);

  const endX = Math.round(vw * 0.5 - cardWidth * 0.5);

  const currentX = Math.round((startX + (endX - startX) * clamped) * 100) / 100;

  return {
    cardCount: count,
    cardWidth,
    gap,
    trackWidth,
    startX,
    endX,
    currentX,
    progress: clamped,
  };
}

/**
 * Steps the single-item showcase index by 1 forward or backward when the user scrolls
 * inside any Works section preview modal, clamping safely between 0 and totalItems - 1.
 */
export function stepModalSlideIndex(
  currentIndex: number,
  delta: number,
  totalItems: number,
): number {
  const maxIdx = Math.max(0, totalItems - 1);
  const clampedCurrent = Math.min(Math.max(Math.round(currentIndex), 0), maxIdx);
  if (totalItems <= 1 || delta === 0) return clampedCurrent;
  const direction = delta > 0 ? 1 : -1;
  return Math.min(Math.max(clampedCurrent + direction, 0), maxIdx);
}

export type LightboxIndicatorPlacement = 'bottom' | 'top-right';

/**
 * Places the pagination dot/pill bar at the bottom center exclusively for Long Videos,
 * keeping Posters, Reels, and Branding in the top-right position.
 */
export function resolveLightboxIndicatorPlacement(
  sectionId?: string | null,
): LightboxIndicatorPlacement {
  return sectionId === 'work-long-videos' ? 'bottom' : 'top-right';
}
