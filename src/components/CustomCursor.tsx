import { useEffect, useRef, useState, type RefObject } from 'react';
import {
  GLOBAL_CURSOR_DIAMETER_PX,
  GLOBAL_CURSOR_RADIUS_PX,
  isCustomCursorEnvironmentEligible,
  shouldDelegateGlassToIframe,
  stepCursorPosition,
  type SharedCursorState,
} from '../utils/cursorRevealLogic';
import { GlobalCursorReveal } from './GlobalCursorReveal';

interface CustomCursorProps {
  sharedCursorRef?: RefObject<SharedCursorState>;
}

export function CustomCursor({ sharedCursorRef }: CustomCursorProps) {
  const cursorRef = useRef<HTMLDivElement>(null);
  const curXRef = useRef(-200);
  const curYRef = useRef(-200);
  const visibleRef = useRef(false);

  const [visible, setVisible] = useState(false);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('laptopScreen') === '1' || window.self !== window.top) return;

    const eligible = isCustomCursorEnvironmentEligible({
      hasFinePointer: window.matchMedia('(pointer: fine)').matches,
      hasAnyFinePointer: window.matchMedia('(any-pointer: fine)').matches,
      hasHover: window.matchMedia('(hover: hover)').matches,
      hasAnyHover: window.matchMedia('(any-hover: hover)').matches,
      coarseOnly: window.matchMedia('(hover: none) and (pointer: coarse)').matches,
    });
    if (!eligible) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setEnabled(true);

    let mouseX = -200;
    let mouseY = -200;
    let initialized = false;
    let rafId = 0;

    const showAt = (x: number, y: number) => {
      mouseX = x;
      mouseY = y;
      if (!initialized) {
        curXRef.current = x;
        curYRef.current = y;
        initialized = true;
      }
      if (!visibleRef.current) {
        visibleRef.current = true;
        setVisible(true);
      }
    };

    const hideCursor = () => {
      if (visibleRef.current) {
        visibleRef.current = false;
        setVisible(false);
      }
      if (sharedCursorRef?.current) {
        sharedCursorRef.current.visible = false;
      }
    };

    const onMouseMove = (e: MouseEvent) => {
      showAt(e.clientX, e.clientY);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      showAt(e.clientX, e.clientY);
    };

    const onDocMouseLeave = (e: MouseEvent) => {
      // Do not hide when crossing inside the viewport (e.g. moving into the Hero iframe)
      const related = e.relatedTarget as Node | null;
      if (related) return;
      if (
        e.clientX > 1 &&
        e.clientY > 1 &&
        e.clientX < window.innerWidth - 1 &&
        e.clientY < window.innerHeight - 1
      ) {
        return;
      }
      hideCursor();
    };

    const onWindowBlur = () => {
      // Clicking inside our own embedded Hero iframe focuses the iframe, not an external window
      if (document.activeElement?.tagName === 'IFRAME') return;
      hideCursor();
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        hideCursor();
      }
    };

    const onMessage = (
      event: MessageEvent<{
        type?: string;
        viewportX?: number | null;
        viewportY?: number | null;
        fromIframe?: boolean;
      }>,
    ) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type === '24cs-cursor-sync') {
        if (typeof event.data.viewportX === 'number' && typeof event.data.viewportY === 'number') {
          if (event.data.fromIframe) {
            const iframe = document.querySelector<HTMLIFrameElement>(
              '[data-testid="laptop-homepage-iframe"]',
            );
            if (iframe) {
              const r = iframe.getBoundingClientRect();
              const nativeW = iframe.offsetWidth || r.width;
              const scaleX = nativeW > 0 ? r.width / nativeW : 1;
              const localScale = scaleX > 0.01 ? scaleX : 1;
              showAt(
                r.left + event.data.viewportX * localScale,
                r.top + event.data.viewportY * localScale,
              );
              return;
            }
          }
          showAt(event.data.viewportX, event.data.viewportY);
        }
      }
    };

    const syncEmbeddedHeroFrame = (cx: number, cy: number, isVis: boolean) => {
      const iframe = document.querySelector<HTMLIFrameElement>(
        '[data-testid="laptop-homepage-iframe"]',
      );
      const win = iframe?.contentWindow;
      if (!iframe || !win) return;

      const r = iframe.getBoundingClientRect();
      const nativeW = iframe.offsetWidth || r.width;
      const scaleX = nativeW > 0 ? r.width / nativeW : 1;
      const localScale = scaleX > 0.01 ? scaleX : 1;

      const heroEl = document.querySelector<HTMLElement>('[data-testid="hero-section"]');
      const navPill = document.querySelector<HTMLElement>('[data-testid="floating-nav-pill"]');
      const navPillRect = navPill ? navPill.getBoundingClientRect() : null;
      const overNavPill = Boolean(
        navPillRect &&
          cx >= navPillRect.left &&
          cx <= navPillRect.right &&
          cy >= navPillRect.top &&
          cy <= navPillRect.bottom,
      );

      const showGlass = shouldDelegateGlassToIframe({
        cursorX: cx,
        cursorY: cy,
        cursorVisible: isVis,
        isHeroFullscreen: heroEl?.dataset.heroPhase === 'fullscreen',
        iframeRect: r,
        overNavPill,
      });

      win.postMessage(
        {
          type: '24cs-lens-frame',
          x: (cx - r.left) / localScale,
          y: (cy - r.top) / localScale,
          radius: GLOBAL_CURSOR_RADIUS_PX / localScale,
          visible: isVis,
          showGlass,
        },
        window.location.origin,
      );
    };

    const tick = () => {
      curXRef.current = stepCursorPosition(curXRef.current, mouseX, reducedMotion, 0.62);
      curYRef.current = stepCursorPosition(curYRef.current, mouseY, reducedMotion, 0.62);

      if (sharedCursorRef?.current) {
        sharedCursorRef.current.x = curXRef.current;
        sharedCursorRef.current.y = curYRef.current;
        sharedCursorRef.current.visible = visibleRef.current;
      }

      if (cursorRef.current) {
        cursorRef.current.style.transform = `translate3d(${curXRef.current.toFixed(2)}px, ${curYRef.current.toFixed(2)}px, 0) translate(-50%, -50%)`;
      }

      syncEmbeddedHeroFrame(curXRef.current, curYRef.current, visibleRef.current);
      rafId = requestAnimationFrame(tick);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        hideCursor();
      }
    };

    const onTouchStart = () => {
      hideCursor();
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    document.addEventListener('mouseleave', onDocMouseLeave);
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('blur', onWindowBlur);
    window.addEventListener('message', onMessage);
    rafId = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('touchstart', onTouchStart);
      document.removeEventListener('mouseleave', onDocMouseLeave);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('blur', onWindowBlur);
      window.removeEventListener('message', onMessage);
      cancelAnimationFrame(rafId);
    };
  }, [sharedCursorRef]);

  if (!enabled) return null;

  return (
    <>
      <GlobalCursorReveal
        xRef={curXRef}
        yRef={curYRef}
        visibleRef={visibleRef}
      />

      {/* Crisp thin glass rim above text & 3D laptop, leaving native OS pointer untouched in center */}
      <div
        ref={cursorRef}
        data-testid="custom-cursor"
        data-cursor-mode="lens"
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-[99] rounded-full transition-opacity duration-150 ease-out"
        style={{
          width: GLOBAL_CURSOR_DIAMETER_PX,
          height: GLOBAL_CURSOR_DIAMETER_PX,
          opacity: visible ? 1 : 0,
          transform: 'translate3d(-200px, -200px, 0) translate(-50%, -50%)',
          border: '1px solid rgba(255, 255, 255, 0.28)',
          boxShadow:
            'inset 0 1px 2px rgba(255, 255, 255, 0.22), inset 0 -1px 2px rgba(0, 0, 0, 0.38)',
        }}
      />
    </>
  );
}
