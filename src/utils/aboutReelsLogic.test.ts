import test from 'node:test';
import assert from 'node:assert/strict';
import { ABOUT_REELS, computeAboutReelSequence } from './aboutReelsLogic';

test('ABOUT_REELS contains all four uploaded reel assets in sequence', () => {
  assert.equal(ABOUT_REELS.length, 4);
  for (const reel of ABOUT_REELS) {
    assert.ok(reel.videoUrl.startsWith('/assets/aistudio/'));
    assert.ok(reel.videoUrl.endsWith('.mp4'));
  }
});

test('computeAboutReelSequence advances reels one after one from progress 0 to 1', () => {
  const step0 = computeAboutReelSequence(0, 4);
  assert.equal(step0.activeIndex, 0);
  assert.equal(step0.counterLabel, '01 / 04');
  assert.equal(step0.cards[0].translateYPercent, 0);
  assert.equal(step0.cards[0].opacity, 1);
  assert.equal(step0.cards[1].opacity, 0);

  const headHold = computeAboutReelSequence(0.08, 4);
  assert.equal(headHold.activeIndex, 0);
  assert.equal(headHold.cards[0].translateYPercent, 0);

  const step1 = computeAboutReelSequence(0.08 + 0.8 / 3, 4);
  assert.equal(step1.activeIndex, 1);
  assert.equal(step1.counterLabel, '02 / 04');
  assert.ok(Math.abs(step1.cards[1].translateYPercent) < 0.01);
  assert.ok(step1.cards[1].opacity > 0.99);
  assert.ok(step1.cards[0].translateYPercent < -90);

  const step2 = computeAboutReelSequence(0.08 + (2 * 0.8) / 3, 4);
  assert.equal(step2.activeIndex, 2);
  assert.equal(step2.counterLabel, '03 / 04');
  assert.ok(Math.abs(step2.cards[2].translateYPercent) < 0.01);

  const step3 = computeAboutReelSequence(1, 4);
  assert.equal(step3.activeIndex, 3);
  assert.equal(step3.counterLabel, '04 / 04');
  assert.equal(step3.cards[3].translateYPercent, 0);
  assert.equal(step3.cards[3].opacity, 1);

  const tailHoldStart = computeAboutReelSequence(0.88, 4);
  assert.equal(tailHoldStart.activeIndex, 3);
  assert.equal(tailHoldStart.cards[3].translateYPercent, 0);
  assert.equal(tailHoldStart.cards[3].opacity, 1);
});

test('computeAboutReelSequence smoothly transitions between adjacent reels at midpoint', () => {
  const mid = computeAboutReelSequence(0.08 + 0.8 / 6, 4); // midpoint between reel 0 and reel 1
  assert.ok(mid.cards[0].translateYPercent < 0);
  assert.ok(mid.cards[1].translateYPercent > 0);
  assert.ok(mid.cards[0].opacity > 0.2 && mid.cards[0].opacity < 0.8);
  assert.ok(mid.cards[1].opacity > 0.2 && mid.cards[1].opacity < 0.8);
});
