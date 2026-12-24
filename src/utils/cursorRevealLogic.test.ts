import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCircleClipPath,
  classifyCursorRevealKind,
  computeLaptopRevealClip,
  doesRectIntersectCircle,
  GLOBAL_CURSOR_DIAMETER_PX,
  GLOBAL_CURSOR_RADIUS_PX,
  isCustomCursorEnvironmentEligible,
  resolveGlassLensTone,
  shouldDelegateGlassToIframe,
  stepCursorPosition,
} from './cursorRevealLogic';

test('global cursor keeps fixed 120px diameter within 110-130px specification across all sections', () => {
  assert.equal(GLOBAL_CURSOR_DIAMETER_PX, GLOBAL_CURSOR_RADIUS_PX * 2);
  assert.equal(GLOBAL_CURSOR_DIAMETER_PX, 120);
  assert.ok(GLOBAL_CURSOR_DIAMETER_PX >= 110 && GLOBAL_CURSOR_DIAMETER_PX <= 130);
});

test('doesRectIntersectCircle detects intersecting text and buttons accurately', () => {
  const rect = { left: 100, top: 200, right: 300, bottom: 260 };

  assert.equal(doesRectIntersectCircle(rect, 200, 230, 60), true);
  assert.equal(doesRectIntersectCircle(rect, 45, 230, 60), true);
  assert.equal(doesRectIntersectCircle(rect, 35, 230, 60), false);
  assert.equal(doesRectIntersectCircle(rect, 200, 350, 60), false);
});

test('classifyCursorRevealKind assigns high-contrast alternate colors for light text, accent text, dark text, buttons, and brand logo', () => {
  assert.equal(
    classifyCursorRevealKind({
      tagName: 'IMG',
      color: 'rgb(245, 250, 255)',
      backgroundColor: 'rgba(0, 0, 0, 0)',
      hasBrandLogoHint: true,
    }),
    'brand-logo',
  );

  assert.equal(
    classifyCursorRevealKind({
      tagName: 'H1',
      color: 'rgb(245, 250, 255)',
      backgroundColor: 'rgba(0, 0, 0, 0)',
    }),
    'text-to-accent',
  );

  assert.equal(
    classifyCursorRevealKind({
      tagName: 'P',
      color: 'rgb(53, 185, 255)',
      backgroundColor: 'rgba(0, 0, 0, 0)',
    }),
    'accent-to-white',
  );

  assert.equal(
    classifyCursorRevealKind({
      tagName: 'H3',
      color: 'rgb(9, 9, 11)',
      backgroundColor: 'rgba(0, 0, 0, 0)',
    }),
    'dark-to-blue',
  );

  assert.equal(
    classifyCursorRevealKind({
      tagName: 'BUTTON',
      color: 'rgb(245, 250, 255)',
      backgroundColor: 'rgb(8, 123, 203)',
    }),
    'btn-solid-blue',
  );

  assert.equal(
    classifyCursorRevealKind({
      tagName: 'BUTTON',
      color: 'rgb(245, 250, 255)',
      backgroundColor: 'rgba(16, 59, 112, 0.55)',
      borderColor: 'rgba(53, 185, 255, 0.45)',
    }),
    'btn-dark-outline',
  );

  assert.equal(
    classifyCursorRevealKind({
      tagName: 'A',
      color: 'rgb(245, 250, 255)',
      backgroundColor: 'rgba(0, 0, 0, 0)',
      isNavLink: true,
    }),
    'nav-link',
  );
});

test('buildCircleClipPath formats valid CSS circle clip-path when visible and collapses when hidden', () => {
  assert.equal(buildCircleClipPath(320, 180, 60, true), 'circle(60.0px at 320.0px 180.0px)');
  assert.equal(buildCircleClipPath(320, 180, 60, false), 'circle(0px at -200px -200px)');
});

test('computeLaptopRevealClip maps cursor to hero-local circle mask and hides when off-section or fullscreen', () => {
  const sectionRect = { left: 0, top: 0, right: 1440, bottom: 900 };

  const active = computeLaptopRevealClip({
    cursorX: 720,
    cursorY: 450,
    cursorVisible: true,
    sectionRect,
    radiusPx: 60,
    isFullscreen: false,
  });
  assert.equal(active.active, true);
  assert.equal(active.clipPath, 'circle(60.0px at 720.0px 450.0px)');

  const fullscreen = computeLaptopRevealClip({
    cursorX: 720,
    cursorY: 450,
    cursorVisible: true,
    sectionRect,
    radiusPx: 60,
    isFullscreen: true,
  });
  assert.equal(fullscreen.active, false);
  assert.equal(fullscreen.clipPath, 'circle(0px at -200px -200px)');

  const hidden = computeLaptopRevealClip({
    cursorX: 720,
    cursorY: 450,
    cursorVisible: false,
    sectionRect,
    radiusPx: 60,
    isFullscreen: false,
  });
  assert.equal(hidden.active, false);
});

test('shouldDelegateGlassToIframe hands off glass disc only when cursor is inside active fullscreen hero iframe and off nav pill', () => {
  const iframeRect = { left: 0, top: 0, right: 1440, bottom: 900 };

  assert.equal(
    shouldDelegateGlassToIframe({
      cursorX: 720,
      cursorY: 450,
      cursorVisible: true,
      isHeroFullscreen: true,
      iframeRect,
      overNavPill: false,
    }),
    true,
  );

  assert.equal(
    shouldDelegateGlassToIframe({
      cursorX: 720,
      cursorY: 32,
      cursorVisible: true,
      isHeroFullscreen: true,
      iframeRect,
      overNavPill: true,
    }),
    false,
  );

  // When scrolled down to About / Works / Contact (iframe scrolled above viewport)
  assert.equal(
    shouldDelegateGlassToIframe({
      cursorX: 720,
      cursorY: 450,
      cursorVisible: true,
      isHeroFullscreen: true,
      iframeRect: { left: 0, top: -900, right: 1440, bottom: 0 },
      overNavPill: false,
    }),
    false,
  );
});

test('isCustomCursorEnvironmentEligible allows desktop and hybrid touch-laptops while disabling pure touch devices', () => {
  assert.equal(
    isCustomCursorEnvironmentEligible({
      hasFinePointer: true,
      hasAnyFinePointer: true,
      hasHover: true,
      hasAnyHover: true,
      coarseOnly: false,
    }),
    true,
  );

  // Hybrid touchscreen laptop where OS exposes coarse primary + fine trackpad
  assert.equal(
    isCustomCursorEnvironmentEligible({
      hasFinePointer: false,
      hasAnyFinePointer: true,
      hasHover: false,
      hasAnyHover: true,
      coarseOnly: true,
    }),
    true,
  );

  // Pure mobile/tablet touch-only device
  assert.equal(
    isCustomCursorEnvironmentEligible({
      hasFinePointer: false,
      hasAnyFinePointer: false,
      hasHover: false,
      hasAnyHover: false,
      coarseOnly: true,
    }),
    false,
  );
});

test('stepCursorPosition tracks smoothly on normal mode and snaps instantly when reducedMotion is active', () => {
  assert.equal(stepCursorPosition(100, 200, true), 200);
  const next = stepCursorPosition(100, 200, false, 0.62);
  assert.ok(next > 160 && next < 165);
  assert.equal(stepCursorPosition(199.9, 200, false), 200);
});

test('resolveGlassLensTone uses clear optical lens over non-fullscreen laptop stage and dark-glass over text or header chrome', () => {
  const heroRect = { left: 0, top: 0, right: 1440, bottom: 900 };

  assert.equal(
    resolveGlassLensTone({
      cursorX: 720,
      cursorY: 495,
      cursorVisible: true,
      isHeroFullscreen: false,
      heroRect,
      overTopChrome: false,
    }),
    'laptop-clear',
  );

  assert.equal(
    resolveGlassLensTone({
      cursorX: 720,
      cursorY: 32,
      cursorVisible: true,
      isHeroFullscreen: false,
      heroRect,
      overTopChrome: true,
    }),
    'dark-glass',
  );

  assert.equal(
    resolveGlassLensTone({
      cursorX: 360,
      cursorY: 360,
      cursorVisible: true,
      isHeroFullscreen: true,
      heroRect,
      overTopChrome: false,
    }),
    'dark-glass',
  );
});
