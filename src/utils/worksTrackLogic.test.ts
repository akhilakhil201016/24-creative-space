import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SECOND_UPLOADED_LONG_VIDEO_URL,
  UPLOADED_LONG_AUDIO_URL,
  UPLOADED_LONG_VIDEO_URL,
  WORK_BRANDING_WORKS,
  WORK_LONG_VIDEO_WORKS,
  WORK_POSTER_WORKS,
  WORK_REEL_WORKS,
  WORK_STAGE_CARDS,
  computeWorksTrackLayout,
  formatMediaTime,
  isAudioOnlyMedia,
  resolveLightboxIndicatorPlacement,
  resolveLongVideoItems,
  stepModalSlideIndex,
} from './worksTrackLogic';

test('WORK_STAGE_CARDS defines the four cards with Long Videos in the third slot and no Logo Designing', () => {
  assert.deepEqual(
    WORK_STAGE_CARDS.map((card) => card.title),
    ['Poster', 'Reels', 'Long Videos', 'Branding'],
  );

  const poster = WORK_STAGE_CARDS[0];
  const reels = WORK_STAGE_CARDS[1];
  const longVideos = WORK_STAGE_CARDS[2];
  const branding = WORK_STAGE_CARDS[3];

  assert.equal(poster.hasPosterWorks, true);
  assert.equal(WORK_POSTER_WORKS.length, 6);
  assert.deepEqual(
    WORK_POSTER_WORKS.map((p) => p.imageUrl),
    [
      '/assets/aistudio/shape_poster_2_3f47d7d9.png',
      '/assets/aistudio/shape_poster_3_f3e837a7.png',
      '/assets/aistudio/shape_poster_8209a049.png',
      '/assets/aistudio/game_poster_260da034.png',
      '/assets/aistudio/poster_1_706444f3.png',
      '/assets/aistudio/movie_poster_4525ddfe.png',
    ],
  );

  assert.equal(longVideos.hasLongVideoWorks, true);
  assert.equal(WORK_LONG_VIDEO_WORKS.length, 5);
  assert.equal(WORK_LONG_VIDEO_WORKS[0].videoUrl, SECOND_UPLOADED_LONG_VIDEO_URL);
  assert.equal(WORK_LONG_VIDEO_WORKS[1].videoUrl, UPLOADED_LONG_VIDEO_URL);
  assert.equal(WORK_LONG_VIDEO_WORKS[2].videoUrl, UPLOADED_LONG_AUDIO_URL);
  assert.ok(WORK_LONG_VIDEO_WORKS.every((vid) => vid.thumbnailUrl.length > 0));

  const resolvedFromEmpty = resolveLongVideoItems([]);
  assert.equal(resolvedFromEmpty[0].videoUrl, SECOND_UPLOADED_LONG_VIDEO_URL);
  assert.equal(resolvedFromEmpty[1].videoUrl, UPLOADED_LONG_VIDEO_URL);
  assert.equal(resolvedFromEmpty[2].videoUrl, UPLOADED_LONG_AUDIO_URL);

  const resolvedFromLegacySeed = resolveLongVideoItems([
    {
      id: 'vid-slot-01',
      title: 'Legacy Slot',
      category: 'Cinematic Reels',
      year: '2026',
      duration: '01:00',
      description: 'Legacy',
      thumbnailUrl: '/src/assets/images/video_thumb_cinematic_1796651025852.jpg',
      videoUrl: '',
      isTemplateSlot: true,
      aspectVariant: 'landscape',
    },
  ]);
  assert.equal(resolvedFromLegacySeed[0].videoUrl, SECOND_UPLOADED_LONG_VIDEO_URL);
  assert.equal(resolvedFromLegacySeed[1].videoUrl, UPLOADED_LONG_VIDEO_URL);
  assert.equal(resolvedFromLegacySeed[2].videoUrl, UPLOADED_LONG_AUDIO_URL);

  assert.equal(branding.hasBrandingWorks, true);
  assert.equal(branding.isMonochromeBox, false);
  assert.equal(WORK_BRANDING_WORKS.length, 9);
  assert.deepEqual(
    WORK_BRANDING_WORKS.map((item) => item.imageUrl),
    [
      '/assets/aistudio/Screenshot_2026-12-11_211431_bcb7174b.png',
      '/assets/aistudio/Screenshot_2026-12-11_211510_eb4245da.png',
      '/assets/aistudio/Screenshot_2026-12-11_211526_ed2212fc.png',
      '/assets/aistudio/Screenshot_2026-12-11_211539_b117ee95.png',
      '/assets/aistudio/Screenshot_2026-12-11_211554_bb595f54.png',
      '/assets/aistudio/Screenshot_2026-12-11_211606_3202871b.png',
      '/assets/aistudio/Screenshot_2026-12-11_211619_8cd383a4.png',
      '/assets/aistudio/Screenshot_2026-12-11_211413_edaa37ce.png',
      '/assets/aistudio/Screenshot_2026-12-11_211446_83af4237.png',
    ],
  );
  assert.equal(reels.hasReelWorks, true);
  assert.equal(WORK_REEL_WORKS.length, 4);
  assert.ok(WORK_REEL_WORKS.every((reel) => reel.videoUrl.endsWith('.mp4')));
});

test('computeWorksTrackLayout glides monotonically from left to right on desktop', () => {
  const start = computeWorksTrackLayout(0, 1440);
  const mid = computeWorksTrackLayout(0.5, 1440);
  const end = computeWorksTrackLayout(1, 1440);

  assert.ok(start.currentX < 0, 'starts anchored on the left side of the viewport');
  assert.ok(mid.currentX > start.currentX, 'scroll moves cards rightward at midpoint');
  assert.ok(end.currentX > mid.currentX, 'scroll continues moving cards rightward to end');
  assert.ok(end.currentX > 0, 'sweeps across so left-most card finishes cleanly centered');
});

test('computeWorksTrackLayout adapts card sizing and keeps left-to-right motion on mobile', () => {
  const start = computeWorksTrackLayout(0, 390);
  const end = computeWorksTrackLayout(1, 390);

  assert.equal(start.cardWidth, 272);
  assert.ok(start.startX < 0);
  assert.ok(end.currentX > start.startX);

  const firstCardCenterAtEnd = end.currentX + end.cardWidth * 0.5;
  assert.ok(
    Math.abs(firstCardCenterAtEnd - 195) <= 2,
    'centers final arriving card inside mobile viewport when scroll finishes',
  );
});

test('computeWorksTrackLayout clamps out-of-range scroll progress bounds', () => {
  const below = computeWorksTrackLayout(-0.4, 1440);
  const zero = computeWorksTrackLayout(0, 1440);
  const above = computeWorksTrackLayout(1.6, 1440);
  const one = computeWorksTrackLayout(1, 1440);

  assert.equal(below.currentX, zero.currentX);
  assert.equal(above.currentX, one.currentX);
});

test('stepModalSlideIndex advances one item per scroll and clamps cleanly at bounds', () => {
  assert.equal(stepModalSlideIndex(0, 120, 6), 1);
  assert.equal(stepModalSlideIndex(1, 120, 6), 2);
  assert.equal(stepModalSlideIndex(2, -120, 6), 1);
  assert.equal(stepModalSlideIndex(0, -120, 6), 0);
  assert.equal(stepModalSlideIndex(5, 120, 6), 5);
  assert.equal(stepModalSlideIndex(0, 120, 1), 0);
});

test('resolveLightboxIndicatorPlacement moves dots to bottom exclusively for Long Videos', () => {
  assert.equal(resolveLightboxIndicatorPlacement('work-long-videos'), 'bottom');
  assert.equal(resolveLightboxIndicatorPlacement('work-poster'), 'top-right');
  assert.equal(resolveLightboxIndicatorPlacement('work-reels'), 'top-right');
  assert.equal(resolveLightboxIndicatorPlacement('work-branding'), 'top-right');
});

test('isAudioOnlyMedia and formatMediaTime classify audio URLs and format timestamps', () => {
  assert.equal(isAudioOnlyMedia(UPLOADED_LONG_AUDIO_URL), true);
  assert.equal(isAudioOnlyMedia(SECOND_UPLOADED_LONG_VIDEO_URL), false);
  assert.equal(formatMediaTime(0), '0:00');
  assert.equal(formatMediaTime(83.4), '1:23');
  assert.equal(formatMediaTime(128), '2:08');
});
