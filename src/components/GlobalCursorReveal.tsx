import { useEffect, useRef, useState, type RefObject } from 'react';
import {
  HOVER_BRAND_LOGO_SRC,
  getCachedTransparentBrandLogoDataUrl,
  loadTransparentBrandLogoCanvas,
} from '../utils/brandLogoKeying';
import {
  buildCircleClipPath,
  classifyCursorRevealKind,
  doesRectIntersectCircle,
  GLOBAL_CURSOR_DIAMETER_PX,
  GLOBAL_CURSOR_RADIUS_PX,
  isCustomCursorEnvironmentEligible,
  resolveGlassLensTone,
  shouldDelegateGlassToIframe,
  type CursorRevealKind,
} from '../utils/cursorRevealLogic';

interface GlobalCursorRevealProps {
  xRef?: RefObject<number>;
  yRef?: RefObject<number>;
  visibleRef?: RefObject<boolean>;
  embeddedMode?: boolean;
}

interface CachedClone {
  clone: HTMLElement;
  kind: CursorRevealKind;
  contentSig: string;
}

const CANDIDATE_SELECTOR =
  'button, a[href], h1, h2, h3, h4, p, label, [data-hover-text], [data-reveal-text], [data-reveal-brand-logo]';

function isNodeEligible(el: HTMLElement): boolean {
  if (!el.isConnected) return false;
  if (el.dataset.cursorReveal === 'ignore') return false;
  if (el.closest('[data-cursor-reveal-stage]')) return false;
  if (el.closest('[data-cursor-reveal-subtree="ignore"]')) return false;
  if (el.closest('#preloader')) return false;

  const tag = el.tagName.toUpperCase();
  const isInteractive = tag === 'BUTTON' || tag === 'A';

  if (!isInteractive) {
    const parentInteractive = el.closest('button, a[href]') as HTMLElement | null;
    if (parentInteractive && parentInteractive.dataset.cursorReveal !== 'ignore') {
      return false;
    }
    const parentTextCandidate = el.parentElement?.closest(
      'h1, h2, h3, h4, p, label, [data-hover-text], [data-reveal-text], [data-reveal-brand-logo]',
    ) as HTMLElement | null;
    if (parentTextCandidate && parentTextCandidate.dataset.cursorReveal !== 'ignore') {
      return false;
    }
  }

  return true;
}

function getActiveSearchRoot(): HTMLElement {
  const dialogs = Array.from(document.querySelectorAll<HTMLElement>('[role="dialog"]')).filter(
    (d) => {
      const cs = window.getComputedStyle(d);
      return cs.display !== 'none' && cs.visibility !== 'hidden' && Number.parseFloat(cs.opacity) > 0.1;
    },
  );
  if (dialogs.length > 0) {
    return dialogs[dialogs.length - 1];
  }
  return document.body;
}

function isElementRenderableAndUnclipped(el: HTMLElement, rect: DOMRect): boolean {
  if (rect.width <= 0.5 || rect.height <= 0.5) return false;
  if (
    rect.right < 0 ||
    rect.bottom < 0 ||
    rect.left > window.innerWidth ||
    rect.top > window.innerHeight
  ) {
    return false;
  }

  let cur: HTMLElement | null = el;
  let depth = 0;
  while (cur && cur !== document.body && depth < 7) {
    if (cur.getAttribute('aria-hidden') === 'true' && depth > 0) {
      return false;
    }
    const cs = window.getComputedStyle(cur);
    if (
      cs.display === 'none' ||
      cs.visibility === 'hidden' ||
      Number.parseFloat(cs.opacity) < 0.25
    ) {
      return false;
    }
    if (
      depth > 0 &&
      (cs.overflowX === 'hidden' ||
        cs.overflowY === 'hidden' ||
        cs.overflow === 'hidden' ||
        cs.overflow === 'clip' ||
        cs.overflowY === 'auto')
    ) {
      const pr = cur.getBoundingClientRect();
      if (
        rect.right <= pr.left + 1 ||
        rect.left >= pr.right - 1 ||
        rect.bottom <= pr.top + 1 ||
        rect.top >= pr.bottom - 1
      ) {
        return false;
      }
    }
    cur = cur.parentElement;
    depth += 1;
  }

  return true;
}

function sanitizeClonedSubtree(root: HTMLElement) {
  const cleanNode = (node: HTMLElement) => {
    node.removeAttribute('id');
    node.removeAttribute('data-testid');
    node.removeAttribute('data-cursor-reveal');
    node.removeAttribute('data-hover-text');
    node.removeAttribute('data-reveal-text');
    node.removeAttribute('data-reveal-brand-logo');
    node.removeAttribute('tabindex');
    node.style.pointerEvents = 'none';
    if (node instanceof HTMLAnchorElement || node instanceof HTMLButtonElement) {
      node.tabIndex = -1;
    }
  };
  cleanNode(root);
  root.querySelectorAll<HTMLElement>('*').forEach(cleanNode);
}

function syncCloneStyles(srcEl: HTMLElement, clone: HTMLElement, cs: CSSStyleDeclaration, rect: DOMRect) {
  const s = clone.style;
  const isInline = cs.display === 'inline';

  s.position = 'fixed';
  s.left = '0px';
  s.top = '0px';
  s.margin = '0px';
  s.pointerEvents = 'none';
  s.boxSizing = 'border-box';
  s.transition = 'none';
  s.transform = `translate3d(${rect.left.toFixed(2)}px, ${rect.top.toFixed(2)}px, 0)`;

  if (isInline) {
    s.display = 'inline-block';
    s.width = 'auto';
    s.height = 'auto';
    s.whiteSpace = cs.whiteSpace === 'normal' ? 'nowrap' : cs.whiteSpace;
  } else {
    s.display = cs.display;
    s.width = `${rect.width.toFixed(2)}px`;
    s.height = `${rect.height.toFixed(2)}px`;
    s.whiteSpace = cs.whiteSpace;
  }

  s.fontFamily = cs.fontFamily;
  s.fontSize = cs.fontSize;
  s.fontWeight = cs.fontWeight;
  s.fontStyle = cs.fontStyle;
  s.fontVariantNumeric = cs.fontVariantNumeric;
  s.lineHeight = cs.lineHeight;
  s.letterSpacing = cs.letterSpacing;
  s.wordSpacing = cs.wordSpacing;
  s.textTransform = cs.textTransform;
  s.textAlign = cs.textAlign;
  s.textWrap = cs.textWrap;

  s.paddingTop = cs.paddingTop;
  s.paddingRight = cs.paddingRight;
  s.paddingBottom = cs.paddingBottom;
  s.paddingLeft = cs.paddingLeft;

  s.borderTopWidth = cs.borderTopWidth;
  s.borderRightWidth = cs.borderRightWidth;
  s.borderBottomWidth = cs.borderBottomWidth;
  s.borderLeftWidth = cs.borderLeftWidth;
  s.borderStyle = cs.borderTopStyle;
  s.borderRadius = cs.borderRadius;

  s.flexDirection = cs.flexDirection;
  s.alignItems = cs.alignItems;
  s.justifyContent = cs.justifyContent;
  s.gap = cs.gap;

  if (clone instanceof HTMLImageElement && clone.dataset.revealKind === 'brand-logo') {
    s.objectFit = cs.objectFit || 'contain';
    s.filter =
      'drop-shadow(0 0 1px rgba(255, 69, 34, 0.72)) drop-shadow(0 0 8px rgba(255, 69, 34, 0.42))';
    const nextSrc =
      getCachedTransparentBrandLogoDataUrl(HOVER_BRAND_LOGO_SRC) ?? HOVER_BRAND_LOGO_SRC;
    if (clone.getAttribute('src') !== nextSrc) {
      clone.src = nextSrc;
    }
  }
}

export function GlobalCursorReveal({
  xRef,
  yRef,
  visibleRef,
  embeddedMode = false,
}: GlobalCursorRevealProps) {
  const glassRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(false);

  const localXRef = useRef(-200);
  const localYRef = useRef(-200);
  const localVisibleRef = useRef(false);
  const localShowGlassRef = useRef(true);
  const localRadiusRef = useRef(GLOBAL_CURSOR_RADIUS_PX);

  useEffect(() => {
    const eligible = isCustomCursorEnvironmentEligible({
      hasFinePointer: window.matchMedia('(pointer: fine)').matches,
      hasAnyFinePointer: window.matchMedia('(any-pointer: fine)').matches,
      hasHover: window.matchMedia('(hover: hover)').matches,
      hasAnyHover: window.matchMedia('(any-hover: hover)').matches,
      coarseOnly: window.matchMedia('(hover: none) and (pointer: coarse)').matches,
    });
    if (!eligible) return;

    if (!embeddedMode && window.self !== window.top) return;

    setEnabled(true);
  }, [embeddedMode]);

  useEffect(() => {
    if (!enabled) return;
    const stage = stageRef.current;
    const glass = glassRef.current;
    if (!stage || !glass) return;

    let candidates: HTMLElement[] = [];
    const cache = new Map<HTMLElement, CachedClone>();
    let candidatesDirty = true;

    const refreshCandidates = () => {
      candidatesDirty = false;
      const root = getActiveSearchRoot();
      if (!root) {
        candidates = [];
        return;
      }
      const raw = Array.from(root.querySelectorAll<HTMLElement>(CANDIDATE_SELECTOR));
      candidates = raw.filter(isNodeEligible);
    };

    const observer = new MutationObserver((records) => {
      for (const rec of records) {
        if (rec.target instanceof Node && stage.contains(rec.target)) {
          continue;
        }
        candidatesDirty = true;
        break;
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['role', 'aria-hidden', 'data-cursor-reveal', 'class'],
    });

    loadTransparentBrandLogoCanvas(HOVER_BRAND_LOGO_SRC).catch(() => {});

    const onMessage = (
      event: MessageEvent<{
        type?: string;
        x?: number;
        y?: number;
        radius?: number;
        visible?: boolean;
        showGlass?: boolean;
      }>,
    ) => {
      if (!embeddedMode) return;
      if (event.origin !== window.location.origin) return;
      if (event.data?.type === '24cs-lens-frame') {
        if (typeof event.data.x === 'number') localXRef.current = event.data.x;
        if (typeof event.data.y === 'number') localYRef.current = event.data.y;
        if (typeof event.data.radius === 'number' && event.data.radius > 0) {
          localRadiusRef.current = event.data.radius;
        }
        localVisibleRef.current = Boolean(event.data.visible);
        localShowGlassRef.current =
          typeof event.data.showGlass === 'boolean' ? event.data.showGlass : true;
      }
    };

    window.addEventListener('message', onMessage);

    let rafId = 0;

    const tick = () => {
      if (candidatesDirty) {
        refreshCandidates();
      }

      const cx = embeddedMode ? localXRef.current : (xRef?.current ?? -200);
      const cy = embeddedMode ? localYRef.current : (yRef?.current ?? -200);
      const radius = embeddedMode ? localRadiusRef.current : GLOBAL_CURSOR_RADIUS_PX;
      const isVisible = embeddedMode
        ? localVisibleRef.current
        : Boolean(visibleRef?.current);

      const navPill = !embeddedMode
        ? document.querySelector<HTMLElement>('[data-testid="floating-nav-pill"]')
        : null;
      const navPillRect = navPill ? navPill.getBoundingClientRect() : null;
      const overNavPill = Boolean(
        navPillRect &&
          cx >= navPillRect.left &&
          cx <= navPillRect.right &&
          cy >= navPillRect.top &&
          cy <= navPillRect.bottom,
      );

      // Avoid double-tinting or blurring iframe text when outer cursor is over the interactive fullscreen laptop iframe
      const heroEl = !embeddedMode
        ? document.querySelector<HTMLElement>('[data-testid="hero-section"]')
        : null;
      const iframeEl = !embeddedMode
        ? document.querySelector<HTMLIFrameElement>('[data-testid="laptop-homepage-iframe"]')
        : null;
      const heroRect = heroEl ? heroEl.getBoundingClientRect() : null;
      const topBrandBar = !embeddedMode
        ? document.querySelector<HTMLElement>('[data-testid="top-brand-bar"]')
        : null;
      const topBarRect = topBrandBar ? topBrandBar.getBoundingClientRect() : null;
      const overTopBar = Boolean(
        topBarRect &&
          cx >= topBarRect.left &&
          cx <= topBarRect.right &&
          cy >= topBarRect.top &&
          cy <= topBarRect.bottom,
      );

      const isHeroFullscreen = heroEl?.dataset.heroPhase === 'fullscreen';
      const delegateGlassToIframe = shouldDelegateGlassToIframe({
        cursorX: cx,
        cursorY: cy,
        cursorVisible: isVisible,
        isHeroFullscreen,
        iframeRect: iframeEl ? iframeEl.getBoundingClientRect() : null,
        overNavPill,
      });

      const lensTone = embeddedMode
        ? 'dark-glass'
        : resolveGlassLensTone({
            cursorX: cx,
            cursorY: cy,
            cursorVisible: isVisible,
            isHeroFullscreen,
            heroRect,
            overTopChrome: overNavPill || overTopBar,
          });

      const showGlassDisc = embeddedMode
        ? isVisible && localShowGlassRef.current
        : isVisible && !delegateGlassToIframe;
      glass.style.width = `${(radius * 2).toFixed(1)}px`;
      glass.style.height = `${(radius * 2).toFixed(1)}px`;
      glass.style.opacity = showGlassDisc ? '1' : '0';
      const blurValue = embeddedMode ? 'none' : lensTone === 'laptop-clear' ? 'none' : 'blur(1.4px)';
      glass.style.backdropFilter = blurValue;
      glass.style.setProperty('-webkit-backdrop-filter', blurValue);
      glass.style.background =
        lensTone === 'laptop-clear'
          ? 'radial-gradient(circle at 35% 28%, rgba(255, 255, 255, 0.14) 0%, rgba(185, 226, 255, 0.04) 56%, rgba(120, 195, 255, 0.12) 100%)'
          : 'radial-gradient(circle at 36% 24%, rgba(255, 255, 255, 0.08) 0%, rgba(28, 31, 38, 0.44) 58%, rgba(12, 14, 18, 0.58) 100%)';
      glass.style.transform = `translate3d(${cx.toFixed(2)}px, ${cy.toFixed(2)}px, 0) translate(-50%, -50%)`;

      const clipStr = buildCircleClipPath(cx, cy, radius, isVisible);
      stage.style.clipPath = clipStr;
      stage.style.setProperty('-webkit-clip-path', clipStr);

      if (!isVisible) {
        stage.style.visibility = 'hidden';
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      stage.style.visibility = 'visible';

      const hitRadius = radius + 6;
      const activeSet = new Set<HTMLElement>();

      for (const el of candidates) {
        if (!el.isConnected) {
          candidatesDirty = true;
          continue;
        }

        const rect = el.getBoundingClientRect();
        if (!doesRectIntersectCircle(rect, cx, cy, hitRadius)) {
          continue;
        }

        if (!isElementRenderableAndUnclipped(el, rect)) {
          continue;
        }

        const isInsideNavPill = Boolean(navPill && navPill.contains(el));
        if (
          navPillRect &&
          !isInsideNavPill &&
          doesRectIntersectCircle(navPillRect, cx, cy, radius) &&
          doesRectIntersectCircle(
            {
              left: Math.max(rect.left, navPillRect.left),
              top: Math.max(rect.top, navPillRect.top),
              right: Math.min(rect.right, navPillRect.right),
              bottom: Math.min(rect.bottom, navPillRect.bottom),
            },
            cx,
            cy,
            radius,
          )
        ) {
          // Do not bleed page text behind the fixed glass navbar pill
          if (overNavPill) {
            continue;
          }
        }

        const cs = window.getComputedStyle(el);
        const contentSig = `${el.textContent ?? ''}|${el.className}|${el.getAttribute('src') ?? ''}`;
        let cached = cache.get(el);

        if (!cached || cached.contentSig !== contentSig) {
          if (cached) {
            cached.clone.remove();
          }
          const clone = el.cloneNode(true) as HTMLElement;
          sanitizeClonedSubtree(clone);
          const kind = classifyCursorRevealKind({
            tagName: el.tagName,
            color: cs.color,
            backgroundColor: cs.backgroundColor,
            borderColor: cs.borderTopColor,
            isNavLink: isInsideNavPill,
            hasTextOnlyHint: el.dataset.cursorReveal === 'text-only',
            hasBrandLogoHint: el.dataset.revealBrandLogo === 'true',
          });
          clone.dataset.revealKind = kind;
          stage.appendChild(clone);
          cached = { clone, kind, contentSig };
          cache.set(el, cached);
        }

        syncCloneStyles(el, cached.clone, cs, rect);
        activeSet.add(el);
      }

      for (const [el, entry] of cache.entries()) {
        if (!activeSet.has(el)) {
          entry.clone.remove();
          cache.delete(el);
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    refreshCandidates();
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener('message', onMessage);
      for (const entry of cache.values()) {
        entry.clone.remove();
      }
      cache.clear();
    };
  }, [enabled, embeddedMode, xRef, yRef, visibleRef]);

  if (!enabled) return null;

  return (
    <>
      {/* Dark-grey frosted glass disc strictly UNDER the revealed alternate-color text clones */}
      <div
        ref={glassRef}
        data-cursor-reveal-glass="true"
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-[94] rounded-full transition-opacity duration-150 ease-out"
        style={{
          width: GLOBAL_CURSOR_DIAMETER_PX,
          height: GLOBAL_CURSOR_DIAMETER_PX,
          opacity: 0,
          transform: 'translate3d(-200px, -200px, 0) translate(-50%, -50%)',
          backdropFilter: embeddedMode ? 'none' : 'blur(1.4px)',
          WebkitBackdropFilter: embeddedMode ? 'none' : 'blur(1.4px)',
          background:
            'radial-gradient(circle at 36% 24%, rgba(255, 255, 255, 0.08) 0%, rgba(28, 31, 38, 0.44) 58%, rgba(12, 14, 18, 0.58) 100%)',
        }}
      />

      <div
        ref={stageRef}
        data-testid="cursor-reveal-stage"
        data-cursor-reveal-stage="true"
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[95] overflow-hidden"
        style={{
          clipPath: 'circle(0px at -200px -200px)',
        }}
      />
    </>
  );
}
