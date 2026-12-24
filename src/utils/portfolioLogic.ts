import type {
  DesignCategory,
  DesignProject,
  PortfolioData,
  VideoCategory,
  VideoProject,
} from '../types/portfolio';

export const VIDEO_CATEGORIES: readonly VideoCategory[] = [
  'Cinematic Reels',
  'Short Films',
  'Instagram Reels',
  'Music Videos',
  'Promotional Videos',
  'Commercial Edits',
  'Travel Films',
  'Creative Experiments',
];

export const DESIGN_CATEGORIES: readonly DesignCategory[] = [
  'Movie Posters',
  'Cinematic Posters',
  'Promotional Posters',
  'Social Media Designs',
  'Branding',
  'Typography',
  'Photo Manipulation',
  'Creative Compositions',
  'Advertising Designs',
];

export function filterVideosByCategory(
  videos: VideoProject[],
  category: string,
): VideoProject[] {
  if (!category || category === 'All') {
    return videos;
  }
  return videos.filter((video) => video.category === category);
}

export function filterDesignsByCategory(
  designs: DesignProject[],
  category: string,
): DesignProject[] {
  if (!category || category === 'All') {
    return designs;
  }
  return designs.filter((design) => design.category === category);
}

export function upsertVideoProject(
  videos: VideoProject[],
  item: VideoProject,
): VideoProject[] {
  const idx = videos.findIndex((v) => v.id === item.id);
  if (idx >= 0) {
    const next = [...videos];
    next[idx] = item;
    return next;
  }
  return [item, ...videos];
}

export function removeVideoProject(
  videos: VideoProject[],
  id: string,
): VideoProject[] {
  return videos.filter((v) => v.id !== id);
}

export function upsertDesignProject(
  designs: DesignProject[],
  item: DesignProject,
): DesignProject[] {
  const idx = designs.findIndex((d) => d.id === item.id);
  if (idx >= 0) {
    const next = [...designs];
    next[idx] = item;
    return next;
  }
  return [item, ...designs];
}

export function removeDesignProject(
  designs: DesignProject[],
  id: string,
): DesignProject[] {
  return designs.filter((d) => d.id !== id);
}

export function isValidMediaUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getActiveNavSection(
  offsets: Array<{ id: string; top: number; height: number }>,
  scrollY: number,
  viewportOffset = 220,
): string {
  if (offsets.length === 0) return 'home';
  const probe = scrollY + viewportOffset;
  let current = offsets[0].id;
  for (const section of offsets) {
    if (probe >= section.top) {
      current = section.id;
    }
  }
  return current;
}

export function getPortfolioCounts(data: PortfolioData): {
  totalVideos: number;
  uploadedVideos: number;
  totalDesigns: number;
  uploadedDesigns: number;
} {
  return {
    totalVideos: data.videos.length,
    uploadedVideos: data.videos.filter((v) => !v.isTemplateSlot || Boolean(v.videoUrl)).length,
    totalDesigns: data.designs.length,
    uploadedDesigns: data.designs.filter((d) => !d.isTemplateSlot).length,
  };
}

export interface VideoSequenceState {
  activeIndex: number;
  displayCounter: string;
  progressPercent: number;
}

export function computeVideoSequenceState(
  scrollProgress: number,
  totalCount: number,
): VideoSequenceState {
  if (totalCount <= 0) {
    return {
      activeIndex: 0,
      displayCounter: '00 / 00',
      progressPercent: 0,
    };
  }

  if (totalCount === 1) {
    return {
      activeIndex: 0,
      displayCounter: '01 / 01',
      progressPercent: 100,
    };
  }

  const clamped = Math.min(Math.max(scrollProgress, 0), 1);
  const rawIndex = Math.round(clamped * (totalCount - 1));
  const activeIndex = Math.min(Math.max(rawIndex, 0), totalCount - 1);
  const pad = (n: number) => String(n).padStart(2, '0');

  return {
    activeIndex,
    displayCounter: `${pad(activeIndex + 1)} / ${pad(totalCount)}`,
    progressPercent: Math.round(clamped * 1000) / 10,
  };
}

