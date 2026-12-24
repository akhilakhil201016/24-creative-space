import { GLOBAL_CURSOR_RADIUS_PX } from './cursorRevealLogic';

export type LaptopHeroPhase =
  | 'closed'
  | 'opening'
  | 'zooming'
  | 'fullscreen';

export interface LaptopRigTransform {
  phase: LaptopHeroPhase;
  openProgress: number;
  zoomProgress: number;
  /** X rotation of whole laptop assembly in degrees (negative tilts front downward toward viewer) */
  rigTiltX: number;
  /** X rotation of hinged display lid relative to vertical (0deg upright open, -90deg closed flat on deck) */
  lidAngleDeg: number;
  /** X rotation of keyboard base deck relative to vertical (+90deg flat horizontal forward) */
  deckAngleDeg: number;
  /** Vertical centering offset in px so closed laptop is centered at 0% and screen is centered at >= 46% */
  rigTranslateY: number;
  /** Scale multiplier applied around screen center (1 -> targetFullscreenScale) */
  rigScale: number;
  /** Outer physical laptop chassis width in px (represents 31-33 cm / ~12.6") */
  chassisW: number;
  /** Outer physical laptop chassis depth in px (represents 21.5-23 cm / ~8.74", ratio 0.69375) */
  chassisD: number;
  /** Physical base unibody thickness in px */
  deckThick: number;
  /** Physical lid shell thickness in px (deckThick + lidThick represents 1.5-2 cm / ~0.67") */
  lidThick: number;
  /** Physical inner display width in px (before rigScale) */
  screenW: number;
  /** Physical inner display height in px (before rigScale) */
  screenH: number;
  /** Native resolution width rendered inside iframe */
  iframeW: number;
  /** Native resolution height rendered inside iframe */
  iframeH: number;
  /** Uniform scale fitting iframeW x iframeH into screenW x screenH */
  iframeBaseScale: number;
  /** Outer screen bezel width/height padding in px */
  bezelSide: number;
  bezelTop: number;
  bezelBottom: number;
  /** Bezel corner radius in px (dissolves to 0 at fullscreen) */
  bezelRadius: number;
  /** Opacity of chassis keyboard deck (fades smoothly during zoom) */
  deckOpacity: number;
  /** Opacity of screen bezel & outer metallic border (fades to 0 at fullscreen) */
  bezelOpacity: number;
  /** Opacity of "Scroll to open" indicator at bottom */
  scrollPromptOpacity: number;
  /** Opacity of bottom sequence progress bar */
  chromeOpacity: number;
  /** Whether pointer interaction should pass through into the live homepage iframe */
  screenInteractive: boolean;
}

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge1 <= edge0) return x >= edge1 ? 1 : 0;
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp01(t);
}

// Physical 13" laptop proportions: 32.0 cm wide x 22.2 cm deep x 1.7 cm thick (12.6" x 8.74" x 0.67")
export const LAPTOP_DEPTH_TO_WIDTH = 22.2 / 32.0; // 0.69375
export const LAPTOP_THICKNESS_TO_WIDTH = 1.7 / 32.0; // 0.053125

/**
 * Computes deterministic CSS 3D laptop rig & live-iframe screen zoom transforms
 * using rigid 32 x 22.2 x 1.7 cm laptop proportions and smooth full-window zoom:
 *  - 0.00 -> 0.03: Closed 3D laptop centered in viewport ("closed")
 *  - 0.03 -> 0.46: Rigid lid rotates smoothly open from -90deg to upright facing viewer ("opening")
 *  - 0.46 -> 0.88: Laptop & live homepage screen zoom smoothly to fill full window view ("zooming")
 *  - 0.88 -> 1.00: Live homepage fills 100% of browser window cleanly ("fullscreen")
 */
export function computeLaptopRigTransform(
  viewportW: number,
  viewportH: number,
  masterProgress: number,
): LaptopRigTransform {
  const vw = Math.max(viewportW, 320);
  const vh = Math.max(viewportH, 320);
  const p = clamp01(masterProgress);
  const isPortrait = vw < vh;

  // Rigid laptop physical dimensions matching 32 cm x 22.2 cm x 1.7 cm
  const chassisW = isPortrait
    ? Math.min(vw * 0.84, 344)
    : Math.min(vw * 0.54, vh * 0.84, 780);
  const chassisD = chassisW * LAPTOP_DEPTH_TO_WIDTH;
  const totalThick = chassisW * LAPTOP_THICKNESS_TO_WIDTH;
  const deckThick = totalThick * 0.66;
  const lidThick = totalThick * 0.34;

  // Realistic laptop bezel proportions within the 32 x 22.2 cm chassis
  const bezelSide = chassisW * 0.022;
  const bezelTop = chassisW * 0.030;
  const bezelBottom = chassisW * 0.056;

  // True physical screen inside the lid (~30.6 x 19.45 cm -> ~16:10 laptop display)
  const laptopScreenW = chassisW - bezelSide * 2;
  const laptopScreenH = chassisD - bezelTop - bezelBottom;

  // Timeline stages
  const openProgress = smoothstep(0.02, 0.46, p);
  const zoomProgress = smoothstep(0.46, 0.88, p);
  const bezelDissolve = smoothstep(0.68, 0.88, p);

  // Lid & assembly angles:
  // Closed (0): rigTiltX = -22deg, lidAngleDeg = -90deg (rigidly aligned atop keyboard deck)
  // Open (0.46+): rigTiltX = -11deg, lidAngleDeg = +11deg => total screen angle = 0deg facing viewer
  const rigTiltX = lerp(-22, -11, openProgress) * (1 - smoothstep(0.54, 0.86, p));
  const lidAngleDeg = lerp(-90, 11, openProgress) * (1 - smoothstep(0.54, 0.86, p));
  const deckAngleDeg = 90;

  // Center closed laptop vertically in viewport at p=0; center screen at p>=0.46
  const closedOffsetY = -(chassisD * 0.54);
  const rigTranslateY = lerp(closedOffsetY, 0, openProgress);

  // Subtle entrance pull (0.90 -> 1.0) during lid open, then uniform zoom to full window width
  const openScale = lerp(isPortrait ? 0.92 : 0.90, 1, openProgress);
  const fullWindowWidthScale = vw / laptopScreenW;
  const rigScale = zoomProgress > 0
    ? lerp(1, fullWindowWidthScale, zoomProgress)
    : openScale;

  // Smoothly align inner display container height to exact full window height once zoomed past bezel dissolve
  const targetFullHeightLocal = vh / rigScale;
  const aspectMorph = smoothstep(0.66, 0.88, p);
  const screenW = laptopScreenW;
  const screenH = lerp(laptopScreenH, targetFullHeightLocal, aspectMorph);

  // Keep iframe horizontal resolution fixed (no text re-wrap jank!) and match viewport height at full window view
  const iframeW = isPortrait && aspectMorph < 0.5 ? 1120 : vw;
  const iframeBaseScale = screenW / iframeW;
  const iframeH = Math.round(screenH / iframeBaseScale);

  const deckOpacity = 1 - smoothstep(0.54, 0.76, p);
  const bezelOpacity = 1 - bezelDissolve;
  const bezelRadius = (isPortrait ? 10 : 14) * (1 - bezelDissolve);
  const scrollPromptOpacity = 1 - smoothstep(0.0, 0.08, p);
  const chromeOpacity = 1 - smoothstep(0.70, 0.86, p);

  let phase: LaptopHeroPhase = 'closed';
  if (p >= 0.88) {
    phase = 'fullscreen';
  } else if (p >= 0.46) {
    phase = 'zooming';
  } else if (p > 0.02) {
    phase = 'opening';
  }

  return {
    phase,
    openProgress,
    zoomProgress,
    rigTiltX,
    lidAngleDeg,
    deckAngleDeg,
    rigTranslateY,
    rigScale,
    chassisW,
    chassisD,
    deckThick,
    lidThick,
    screenW,
    screenH,
    iframeW,
    iframeH,
    iframeBaseScale,
    bezelSide,
    bezelTop,
    bezelBottom,
    bezelRadius,
    deckOpacity,
    bezelOpacity,
    scrollPromptOpacity,
    chromeOpacity,
    screenInteractive: p >= 0.86,
  };
}

export interface Hero24HotspotBounds {
  centerX: number;
  centerY: number;
  radiusX: number;
  radiusY: number;
}

/**
 * Returns normalized (0..1) center & ellipse radii of the 3D "24" sculpture
 * matching HeroScene3D's responsive camera placement.
 */
export function getHero24HotspotBounds(width: number): Hero24HotspotBounds {
  if (width < 900) {
    return {
      centerX: 0.56,
      centerY: 0.72,
      radiusX: 0.34,
      radiusY: 0.24,
    };
  }
  return {
    centerX: 0.72,
    centerY: 0.5,
    radiusX: 0.24,
    radiusY: 0.36,
  };
}

/**
 * Checks whether a normalized cursor coordinate (nx, ny in 0..1) lies inside
 * the interactive 3D "24" sculpture region.
 */
export function isPointerOver24Hotspot(
  nx: number,
  ny: number,
  width: number,
): boolean {
  if (!Number.isFinite(nx) || !Number.isFinite(ny)) return false;
  if (nx < 0 || nx > 1 || ny < 0 || ny > 1) return false;
  const bounds = getHero24HotspotBounds(width);
  const dx = (nx - bounds.centerX) / bounds.radiusX;
  const dy = (ny - bounds.centerY) / bounds.radiusY;
  return dx * dx + dy * dy <= 1;
}

export interface PortalMaskTarget {
  xPx: number;
  yPx: number;
  radiusPx: number;
  active: boolean;
}

export const HERO_PORTAL_RADIUS_DESKTOP = GLOBAL_CURSOR_RADIUS_PX;

/**
 * Computes target pixel center & radius for the medium circular reveal lens
 * over the 3D "24" sculpture strictly when hovering (or pinned via click).
 */
export function computeHero24PortalTarget(options: {
  width: number;
  height: number;
  nx: number;
  ny: number;
  pointerInside: boolean;
  scrollProgress: number;
  clickPinned: boolean;
}): PortalMaskTarget {
  const { width, height, nx, ny, pointerInside, clickPinned } = options;
  const w = Math.max(width, 1);
  const h = Math.max(height, 1);
  const bounds = getHero24HotspotBounds(w);

  const overHotspot = pointerInside && isPointerOver24Hotspot(nx, ny, w);
  if (overHotspot || clickPinned) {
    const px = overHotspot ? clamp01(nx) * w : bounds.centerX * w;
    const py = overHotspot ? clamp01(ny) * h : bounds.centerY * h;
    const radius = w < 900 ? Math.round(Math.min(w, h) * 0.14) : HERO_PORTAL_RADIUS_DESKTOP;
    return { xPx: px, yPx: py, radiusPx: radius, active: true };
  }

  return {
    xPx: bounds.centerX * w,
    yPx: bounds.centerY * h,
    radiusPx: 0,
    active: false,
  };
}
