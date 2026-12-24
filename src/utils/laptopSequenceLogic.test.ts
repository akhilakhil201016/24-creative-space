import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeHero24PortalTarget,
  computeLaptopRigTransform,
  isPointerOver24Hotspot,
  LAPTOP_DEPTH_TO_WIDTH,
  LAPTOP_THICKNESS_TO_WIDTH,
} from './laptopSequenceLogic';

test('laptop maintains rigid 32x22.2x1.7cm dimensions across closed and opening phases without stretching', () => {
  const closed = computeLaptopRigTransform(1440, 900, 0);
  const open = computeLaptopRigTransform(1440, 900, 0.46);

  assert.equal(closed.phase, 'closed');
  assert.equal(closed.openProgress, 0);
  assert.equal(closed.zoomProgress, 0);
  assert.ok(closed.lidAngleDeg <= -89, 'lid starts closed flat onto keyboard deck');
  assert.equal(closed.scrollPromptOpacity, 1);
  assert.equal(closed.screenInteractive, false);

  // Physical aspect ratios: 32 cm wide, 22.2 cm deep, 1.7 cm thick
  assert.ok(Math.abs(closed.chassisD / closed.chassisW - LAPTOP_DEPTH_TO_WIDTH) < 0.001);
  assert.ok(
    Math.abs((closed.deckThick + closed.lidThick) / closed.chassisW - LAPTOP_THICKNESS_TO_WIDTH) <
      0.001,
  );
  // Zero deck/chassis stretching as laptop opens
  assert.equal(open.chassisW, closed.chassisW);
  assert.equal(open.chassisD, closed.chassisD);
  assert.equal(open.deckThick, closed.deckThick);
  assert.equal(open.lidThick, closed.lidThick);
});

test('laptop lid opens smoothly to upright facing camera at mid-scroll', () => {
  const midOpen = computeLaptopRigTransform(1440, 900, 0.25);
  assert.equal(midOpen.phase, 'opening');
  assert.ok(midOpen.openProgress > 0.3 && midOpen.openProgress < 0.8);
  assert.ok(midOpen.lidAngleDeg > -90 && midOpen.lidAngleDeg < 11);
  assert.equal(midOpen.zoomProgress, 0);
  assert.equal(midOpen.scrollPromptOpacity, 0);

  const openUpright = computeLaptopRigTransform(1440, 900, 0.46);
  assert.equal(openUpright.openProgress, 1);
  assert.ok(Math.abs(openUpright.rigTiltX + openUpright.lidAngleDeg) < 0.001);
  assert.equal(openUpright.rigTranslateY, 0);
});

test('laptop zooms smoothly to exact full window view on 16:10 and 16:9 screens', () => {
  const zooming = computeLaptopRigTransform(1440, 900, 0.68);
  assert.equal(zooming.phase, 'zooming');
  assert.ok(zooming.rigScale > 1);
  assert.ok(zooming.deckOpacity < 1);

  for (const [vw, vh] of [
    [1440, 900],
    [1920, 1080],
  ]) {
    const fullscreen = computeLaptopRigTransform(vw, vh, 0.96);
    assert.equal(fullscreen.phase, 'fullscreen');
    assert.equal(fullscreen.deckOpacity, 0);
    assert.equal(fullscreen.bezelOpacity, 0);
    assert.equal(fullscreen.bezelRadius, 0);
    assert.equal(fullscreen.screenInteractive, true);

    const renderedW = fullscreen.screenW * fullscreen.rigScale;
    const renderedH = fullscreen.screenH * fullscreen.rigScale;
    assert.ok(Math.abs(renderedW - vw) < 0.5);
    assert.ok(Math.abs(renderedH - vh) < 0.5);
    assert.ok(Math.abs(fullscreen.iframeBaseScale * fullscreen.rigScale - 1) < 0.001);
  }
});

test('portrait mobile viewport starts with rigid widescreen laptop and reaches full window view', () => {
  const mobileClosed = computeLaptopRigTransform(390, 844, 0);
  assert.equal(mobileClosed.phase, 'closed');
  assert.ok(mobileClosed.chassisW > mobileClosed.chassisD, 'closed mobile laptop keeps 32:22.2 widescreen proportions');

  const mobileFull = computeLaptopRigTransform(390, 844, 0.96);
  assert.equal(mobileFull.phase, 'fullscreen');
  assert.ok(Math.abs(mobileFull.screenW * mobileFull.rigScale - 390) < 0.5);
  assert.ok(Math.abs(mobileFull.screenH * mobileFull.rigScale - 844) < 0.5);
  assert.equal(mobileFull.deckOpacity, 0);
  assert.equal(mobileFull.bezelOpacity, 0);
});

test('isPointerOver24Hotspot detects cursor inside 3D 24 region and rejects left hero copy', () => {
  assert.equal(isPointerOver24Hotspot(0.72, 0.5, 1440), true);
  assert.equal(isPointerOver24Hotspot(0.18, 0.5, 1440), false);
  assert.equal(isPointerOver24Hotspot(0.56, 0.72, 390), true);
  assert.equal(isPointerOver24Hotspot(0.2, 0.25, 390), false);
});

test('computeHero24PortalTarget opens medium circular reveal strictly when hovering 24 icon', () => {
  const hovered = computeHero24PortalTarget({
    width: 1440,
    height: 900,
    nx: 0.72,
    ny: 0.5,
    pointerInside: true,
    scrollProgress: 0.95,
    clickPinned: false,
  });
  assert.equal(hovered.active, true);
  assert.equal(hovered.radiusPx, 60);
  assert.ok(Math.abs(hovered.xPx - 1440 * 0.72) < 1);
  assert.ok(Math.abs(hovered.yPx - 900 * 0.5) < 1);

  const idle = computeHero24PortalTarget({
    width: 1440,
    height: 900,
    nx: 0.15,
    ny: 0.5,
    pointerInside: true,
    scrollProgress: 0.5,
    clickPinned: false,
  });
  assert.equal(idle.active, false);
  assert.equal(idle.radiusPx, 0);

  const scrollOnly = computeHero24PortalTarget({
    width: 1440,
    height: 900,
    nx: 0.72,
    ny: 0.5,
    pointerInside: false,
    scrollProgress: 0.5,
    clickPinned: false,
  });
  assert.equal(scrollOnly.active, false);
  assert.equal(scrollOnly.radiusPx, 0);
});

test('laptop smoothly folds back to closed chassis when scrolling progress reverses from fullscreen to 0', () => {
  const full = computeLaptopRigTransform(1440, 900, 0.96);
  const midFold = computeLaptopRigTransform(1440, 900, 0.25);
  const folded = computeLaptopRigTransform(1440, 900, 0);

  assert.equal(full.phase, 'fullscreen');
  assert.equal(midFold.phase, 'opening');
  assert.equal(folded.phase, 'closed');
  assert.ok(folded.lidAngleDeg <= -89);
});


