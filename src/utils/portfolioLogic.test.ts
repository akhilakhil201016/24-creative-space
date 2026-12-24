import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeVideoSequenceState,
  filterDesignsByCategory,
  filterVideosByCategory,
  getActiveNavSection,
  isValidMediaUrl,
  removeDesignProject,
  removeVideoProject,
  upsertDesignProject,
  upsertVideoProject,
} from './portfolioLogic';
import type { DesignProject, VideoProject } from '../types/portfolio';

const sampleVideos: VideoProject[] = [
  {
    id: 'vid-1',
    title: 'Anamorphic Reel Slot 01',
    category: 'Cinematic Reels',
    year: '2026',
    duration: '01:24',
    description: 'Studio reel slot ready for replacement.',
    thumbnailUrl: '/src/assets/images/video_thumb_cinematic_1796651025852.jpg',
    videoUrl: '',
    isTemplateSlot: true,
    aspectVariant: 'landscape',
  },
  {
    id: 'vid-2',
    title: 'Coastal Short Film Slot 02',
    category: 'Short Films',
    year: '2026',
    duration: '03:40',
    description: 'Narrative short film slot.',
    thumbnailUrl: '/src/assets/images/video_thumb_shortfilm_1796651028037.jpg',
    videoUrl: '/uploads/demo.mp4',
    isTemplateSlot: false,
    aspectVariant: 'landscape',
  },
];

const sampleDesigns: DesignProject[] = [
  {
    id: 'des-1',
    title: 'Eclipse Poster Slot 01',
    category: 'Movie Posters',
    year: '2026',
    description: 'Minimalist exhibition poster.',
    imageUrl: '/src/assets/images/poster_movie_eclipse_1796651026250.jpg',
    artworkPreset: 'eclipse',
    layoutSize: 'tall',
    isTemplateSlot: true,
  },
  {
    id: 'des-2',
    title: 'Prism Identity Slot 02',
    category: 'Branding',
    year: '2026',
    description: 'Refractive glass identity.',
    imageUrl: '/src/assets/images/poster_promo_prism_1796651026508.jpg',
    artworkPreset: 'prism',
    layoutSize: 'square',
    isTemplateSlot: true,
  },
];

test('filterVideosByCategory returns all or filtered subset', () => {
  assert.equal(filterVideosByCategory(sampleVideos, 'All').length, 2);
  assert.equal(filterVideosByCategory(sampleVideos, 'Short Films').length, 1);
  assert.equal(filterVideosByCategory(sampleVideos, 'Music Videos').length, 0);
});

test('upsertVideoProject inserts new and updates existing', () => {
  const created = upsertVideoProject(sampleVideos, {
    ...sampleVideos[0],
    id: 'vid-3',
    title: 'New Travel Cut',
  });
  assert.equal(created.length, 3);
  assert.equal(created[0].id, 'vid-3');

  const updated = upsertVideoProject(created, {
    ...sampleVideos[0],
    title: 'Updated Reel Title',
  });
  assert.equal(updated.length, 3);
  assert.equal(updated.find((v) => v.id === 'vid-1')?.title, 'Updated Reel Title');
});

test('removeVideoProject removes matching video id', () => {
  const next = removeVideoProject(sampleVideos, 'vid-1');
  assert.equal(next.length, 1);
  assert.equal(next[0].id, 'vid-2');
});

test('filterDesignsByCategory and design CRUD behave consistently', () => {
  assert.equal(filterDesignsByCategory(sampleDesigns, 'Movie Posters').length, 1);
  const next = upsertDesignProject(sampleDesigns, {
    ...sampleDesigns[0],
    id: 'des-3',
    category: 'Typography',
  });
  assert.equal(next.length, 3);
  assert.equal(removeDesignProject(next, 'des-2').length, 2);
});

test('isValidMediaUrl rejects javascript: and data: XSS vectors', () => {
  assert.equal(isValidMediaUrl('/uploads/reel.mp4'), true);
  assert.equal(isValidMediaUrl('https://cdn.example.com/film.mp4'), true);
  assert.equal(isValidMediaUrl('javascript:alert(1)'), false);
  assert.equal(isValidMediaUrl('data:text/html,<script>alert(1)</script>'), false);
});

test('getActiveNavSection resolves section containing scroll probe', () => {
  const offsets = [
    { id: 'home', top: 0, height: 900 },
    { id: 'about', top: 900, height: 800 },
    { id: 'works', top: 1700, height: 1400 },
    { id: 'contact', top: 3100, height: 900 },
  ];
  assert.equal(getActiveNavSection(offsets, 100), 'home');
  assert.equal(getActiveNavSection(offsets, 850), 'about');
  assert.equal(getActiveNavSection(offsets, 1600), 'works');
  assert.equal(getActiveNavSection(offsets, 2950), 'contact');
});

test('computeVideoSequenceState maps scroll progress to padded counter and clamps bounds', () => {
  assert.deepEqual(computeVideoSequenceState(0, 6), {
    activeIndex: 0,
    displayCounter: '01 / 06',
    progressPercent: 0,
  });
  assert.deepEqual(computeVideoSequenceState(0.4, 6), {
    activeIndex: 2,
    displayCounter: '03 / 06',
    progressPercent: 40,
  });
  assert.deepEqual(computeVideoSequenceState(1.2, 6), {
    activeIndex: 5,
    displayCounter: '06 / 06',
    progressPercent: 100,
  });
  assert.deepEqual(computeVideoSequenceState(0.5, 1), {
    activeIndex: 0,
    displayCounter: '01 / 01',
    progressPercent: 100,
  });
  assert.deepEqual(computeVideoSequenceState(0.5, 0), {
    activeIndex: 0,
    displayCounter: '00 / 00',
    progressPercent: 0,
  });
});
