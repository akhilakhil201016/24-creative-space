export const GLOBAL_CURSOR_RADIUS_PX = 60;
export const GLOBAL_CURSOR_DIAMETER_PX = GLOBAL_CURSOR_RADIUS_PX * 2;

export type CursorRevealKind =
  | 'text-to-accent'
  | 'accent-to-white'
  | 'dark-to-blue'
  | 'btn-solid-blue'
  | 'btn-dark-outline'
  | 'nav-link'
  | 'brand-logo';

export interface RectBounds {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface SharedCursorState {
  x: number;
  y: number;
  visible: boolean;
}

/**
 * Exact AABB-vs-circle intersection check used to mirror only elements
 * overlapping or near the active circular color-reveal lens.
 */
export function doesRectIntersectCircle(
  rect: RectBounds,
  cx: number,
  cy: number,
  radius: number,
): boolean {
  if (rect.right <= rect.left || rect.bottom <= rect.top || radius <= 0) {
    return false;
  }
  const closestX = Math.max(rect.left, Math.min(cx, rect.right));
  const closestY = Math.max(rect.top, Math.min(cy, rect.bottom));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy <= radius * radius;
}

function parseRgb(raw: string): [number, number, number, number] | null {
  const match = raw.match(
    /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,/\s]+([\d.]+))?\s*\)/i,
  );
  if (!match) return null;
  const r = Number(match[1]);
  const g = Number(match[2]);
  const b = Number(match[3]);
  const a = match[4] !== undefined ? Number(match[4]) : 1;
  if ([r, g, b, a].some((n) => Number.isNaN(n))) return null;
  return [r, g, b, a];
}

/**
 * Classifies an element into a high-contrast alternate color reveal style
 * inside the circular lens while keeping outer appearance unchanged.
 */
export function classifyCursorRevealKind(options: {
  tagName: string;
  color: string;
  backgroundColor: string;
  borderColor?: string;
  isNavLink?: boolean;
  hasTextOnlyHint?: boolean;
  hasBrandLogoHint?: boolean;
}): CursorRevealKind {
  if (options.hasBrandLogoHint) {
    return 'brand-logo';
  }

  const tag = options.tagName.toUpperCase();
  const textRgb = parseRgb(options.color);
  const bgRgb = parseRgb(options.backgroundColor);
  const borderRgb = options.borderColor ? parseRgb(options.borderColor) : null;

  if (options.isNavLink) {
    return 'nav-link';
  }

  const isButtonElement =
    (tag === 'BUTTON' || tag === 'A') && !options.hasTextOnlyHint;

  if (isButtonElement) {
    const hasVisibleBg = Boolean(bgRgb && bgRgb[3] > 0.12);
    const hasVisibleBorder = Boolean(borderRgb && borderRgb[3] > 0.12);

    if (hasVisibleBg && bgRgb) {
      // Bright blue solid buttons (e.g. #087BCB / #35B9FF) flip cleanly without neon glow
      const isPrimaryBlueFill = bgRgb[2] > 140 && bgRgb[0] < 90;
      return isPrimaryBlueFill ? 'btn-solid-blue' : 'btn-dark-outline';
    }

    if (hasVisibleBorder) {
      return 'btn-dark-outline';
    }
  }

  if (textRgb) {
    const [r, g, b] = textRgb;
    // Dark ink (e.g. #09090B on light #D6D8DC work boxes) -> crisp deep orange-red
    if (r < 70 && g < 70 && b < 80) {
      return 'dark-to-blue';
    }
    // Electric cyan (#35B9FF) -> bright soft white inside the glass lens
    if (r < 110 && g > 145 && b > 220) {
      return 'accent-to-white';
    }
  }

  return 'text-to-accent';
}

export function buildCircleClipPath(cx: number, cy: number, radius: number, visible: boolean): string {
  if (!visible || radius <= 0) {
    return 'circle(0px at -200px -200px)';
  }
  return `circle(${radius.toFixed(1)}px at ${cx.toFixed(1)}px ${cy.toFixed(1)}px)`;
}

/**
 * Computes viewport-to-hero-section local clip-path for the aligned Windows laptop reveal layer.
 * Keeps the circular mask locked strictly to the 120px glass cursor until fullscreen takeover.
 */
export function computeLaptopRevealClip(options: {
  cursorX: number;
  cursorY: number;
  cursorVisible: boolean;
  sectionRect: RectBounds | null;
  radiusPx: number;
  isFullscreen: boolean;
}): { active: boolean; clipPath: string } {
  const { cursorX, cursorY, cursorVisible, sectionRect, radiusPx, isFullscreen } = options;
  if (
    !cursorVisible ||
    isFullscreen ||
    !sectionRect ||
    radiusPx <= 0 ||
    !Number.isFinite(cursorX) ||
    !Number.isFinite(cursorY)
  ) {
    return {
      active: false,
      clipPath: 'circle(0px at -200px -200px)',
    };
  }

  const localX = cursorX - sectionRect.left;
  const localY = cursorY - sectionRect.top;
  const width = sectionRect.right - sectionRect.left;
  const height = sectionRect.bottom - sectionRect.top;

  if (
    localX + radiusPx < 0 ||
    localY + radiusPx < 0 ||
    localX - radiusPx > width ||
    localY - radiusPx > height
  ) {
    return {
      active: false,
      clipPath: 'circle(0px at -200px -200px)',
    };
  }

  return {
    active: true,
    clipPath: buildCircleClipPath(localX, localY, radiusPx, true),
  };
}

/**
 * Determines whether the fullscreen Hero iframe owns the glass disc
 * (avoiding double dark tinting over Hero text while guaranteeing single-layer
 * glass rendering across Hero, About, Works, Contact, and Footer).
 */
export function shouldDelegateGlassToIframe(options: {
  cursorX: number;
  cursorY: number;
  cursorVisible: boolean;
  isHeroFullscreen: boolean;
  iframeRect: RectBounds | null;
  overNavPill: boolean;
}): boolean {
  const { cursorX, cursorY, cursorVisible, isHeroFullscreen, iframeRect, overNavPill } = options;
  if (!cursorVisible || !isHeroFullscreen || overNavPill || !iframeRect) {
    return false;
  }
  return (
    cursorX >= iframeRect.left &&
    cursorX <= iframeRect.right &&
    cursorY >= iframeRect.top &&
    cursorY <= iframeRect.bottom
  );
}

/**
 * Enables the global circular glass cursor on all desktop/laptop devices
 * (including hybrid touch-screen laptops where any-pointer: fine is true)
 * and disables it on touch-only mobile/tablet devices.
 */
export function isCustomCursorEnvironmentEligible(options: {
  hasFinePointer: boolean;
  hasAnyFinePointer: boolean;
  hasHover: boolean;
  hasAnyHover: boolean;
  coarseOnly: boolean;
}): boolean {
  if (options.coarseOnly && !options.hasAnyFinePointer) {
    return false;
  }
  return (
    options.hasFinePointer ||
    options.hasAnyFinePointer ||
    options.hasHover ||
    options.hasAnyHover
  );
}

/**
 * Smoothly steps the circular glass lens toward the mouse coordinate with minimal lag
 * (or snaps immediately when reducedMotion is enabled).
 */
export function stepCursorPosition(
  current: number,
  target: number,
  reducedMotion: boolean,
  alpha = 0.62,
): number {
  if (reducedMotion || Math.abs(target - current) < 0.25) {
    return target;
  }
  return current + (target - current) * alpha;
}

/**
 * Selects the optical tint for the global circular lens:
 * - Over the non-fullscreen 3D MacBook/Windows hero stage: clean translucent clear-frosted rim
 *   so the glowing cobalt-blue Windows laptop and logo reveal cleanly without dark dimming.
 * - Everywhere else (text, nav, sections): dark-grey frosted glass for crisp orange-red text reveal.
 */
export function resolveGlassLensTone(options: {
  cursorX: number;
  cursorY: number;
  cursorVisible: boolean;
  isHeroFullscreen: boolean;
  heroRect: RectBounds | null;
  overTopChrome: boolean;
}): 'laptop-clear' | 'dark-glass' {
  const { cursorX, cursorY, cursorVisible, isHeroFullscreen, heroRect, overTopChrome } = options;
  if (!cursorVisible || isHeroFullscreen || overTopChrome || !heroRect) {
    return 'dark-glass';
  }
  const insideHero =
    cursorX >= heroRect.left &&
    cursorX <= heroRect.right &&
    cursorY >= heroRect.top &&
    cursorY <= heroRect.bottom;
  return insideHero ? 'laptop-clear' : 'dark-glass';
}

