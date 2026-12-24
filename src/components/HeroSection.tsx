import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, ArrowUpRight, Play } from 'lucide-react';
import { BrandLogo24 } from './BrandLogo24';
import { HeroScene3D, type HeroScene3DInteraction } from './HeroScene3D';
import {
  GLOBAL_CURSOR_RADIUS_PX,
  computeLaptopRevealClip,
  type SharedCursorState,
} from '../utils/cursorRevealLogic';
import { computeLaptopRigTransform } from '../utils/laptopSequenceLogic';
import type { StudioProfile } from '../types/portfolio';

gsap.registerPlugin(ScrollTrigger);

interface HomepageHeroContentProps {
  profile: StudioProfile;
  backdropImageUrl?: string;
  secondaryBackdropUrl?: string;
  onExploreWork: () => void;
  onHireStudio: () => void;
}

/**
 * The actual live Homepage Hero content of 24 Creative Space.
 * Rendered directly inside the 3D laptop's live <iframe src="/?laptopScreen=1"> screen
 * so every text, heading, navbar, 3D "24" sculpture, backdrop images, cursor reveal portal,
 * and button stays synchronized 1:1 with the website source of truth.
 */
export function HomepageHeroContent({
  profile,
  backdropImageUrl: _backdropImageUrl,
  secondaryBackdropUrl: _secondaryBackdropUrl,
  onExploreWork,
  onHireStudio,
}: HomepageHeroContentProps) {
  void _backdropImageUrl;
  void _secondaryBackdropUrl;

  const heroWrapRef = useRef<HTMLElement>(null);

  const pointerStateRef = useRef({
    nx: 0.72,
    ny: 0.5,
    scrollProgress: 0,
  });

  const lensFrameRef = useRef({
    x: -200,
    y: -200,
    radius: GLOBAL_CURSOR_RADIUS_PX,
    visible: false,
  });

  const sceneInteractionRef = useRef<HeroScene3DInteraction>({
    hovered: false,
    nx: 0.72,
    ny: 0.5,
    scrollProgress: 0,
    portalNormX: 0.72,
    portalNormY: 0.5,
    portalRadiusPx: 0,
  });

  const [heroPaused, setHeroPaused] = useState(false);

  // Sync global cursor lens, scroll progress, and pause state into the Three.js "24" sculpture
  useEffect(() => {
    const hero = heroWrapRef.current;
    if (!hero) return;

    let rafId = 0;

    const notifyCursorHost = (viewportX: number, viewportY: number) => {
      if (window.self !== window.top) {
        window.parent.postMessage(
          {
            type: '24cs-cursor-sync',
            viewportX,
            viewportY,
            fromIframe: true,
          },
          window.location.origin,
        );
      }
    };

    const handleMoveCoords = (clientX: number, clientY: number, isTouch = false) => {
      const rect = hero.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = (clientX - rect.left) / rect.width;
      const ny = (clientY - rect.top) / rect.height;
      pointerStateRef.current.nx = nx;
      pointerStateRef.current.ny = ny;

      if (window.self === window.top) {
        if (!isTouch) {
          lensFrameRef.current = {
            x: clientX,
            y: clientY,
            radius: GLOBAL_CURSOR_RADIUS_PX,
            visible: true,
          };
        }
      } else {
        notifyCursorHost(clientX, clientY);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      handleMoveCoords(e.clientX, e.clientY, e.pointerType === 'touch');
    };

    const onMouseMove = (e: MouseEvent) => {
      handleMoveCoords(e.clientX, e.clientY, false);
    };

    const onHostMessage = (
      event: MessageEvent<{
        type?: string;
        x?: number;
        y?: number;
        radius?: number;
        visible?: boolean;
        nx?: number;
        ny?: number;
        progress?: number;
        paused?: boolean;
      }>,
    ) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type === '24cs-lens-frame') {
        if (typeof event.data.x === 'number') lensFrameRef.current.x = event.data.x;
        if (typeof event.data.y === 'number') lensFrameRef.current.y = event.data.y;
        if (typeof event.data.radius === 'number' && event.data.radius > 0) {
          lensFrameRef.current.radius = event.data.radius;
        }
        lensFrameRef.current.visible = Boolean(event.data.visible);
      } else if (event.data?.type === '24cs-pointer') {
        if (typeof event.data.nx === 'number') pointerStateRef.current.nx = event.data.nx;
        if (typeof event.data.ny === 'number') pointerStateRef.current.ny = event.data.ny;
      } else if (event.data?.type === '24cs-scroll' && typeof event.data.progress === 'number') {
        pointerStateRef.current.scrollProgress = event.data.progress;
      } else if (event.data?.type === '24cs-bg-paused') {
        setHeroPaused(Boolean(event.data.paused));
      }
    };

    const tick = () => {
      const rect = hero.getBoundingClientRect();
      const w = Math.max(rect.width, 320);
      const h = Math.max(rect.height, 320);
      const st = pointerStateRef.current;
      const lens = lensFrameRef.current;

      const normX = (lens.x - rect.left) / w;
      const normY = (lens.y - rect.top) / h;
      const portalActive =
        lens.visible &&
        lens.x + lens.radius >= rect.left &&
        lens.x - lens.radius <= rect.right &&
        lens.y + lens.radius >= rect.top &&
        lens.y - lens.radius <= rect.bottom;

      sceneInteractionRef.current = {
        hovered: portalActive,
        nx: lens.visible ? Math.min(Math.max(normX, 0), 1) : st.nx,
        ny: lens.visible ? Math.min(Math.max(normY, 0), 1) : st.ny,
        scrollProgress: st.scrollProgress,
        portalNormX: normX,
        portalNormY: normY,
        portalRadiusPx: portalActive ? lens.radius : 0,
      };

      hero.dataset.portalActive = portalActive ? 'true' : 'false';
      rafId = window.requestAnimationFrame(tick);
    };

    hero.addEventListener('pointermove', onPointerMove, { passive: true });
    hero.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('message', onHostMessage);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      hero.removeEventListener('pointermove', onPointerMove);
      hero.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('message', onHostMessage);
    };
  }, []);

  return (
    <section
      id="home"
      ref={heroWrapRef}
      data-testid="homepage-hero-content"
      data-portal-active="false"
      className="relative flex h-full min-h-screen w-full items-start overflow-hidden bg-[#061426] text-[#F5FAFF] lg:items-center"
    >
      {/* Layer 1 (z-[2]): Signature Three.js 3D "24" Sculpture + Global Circular Lens Hover Reveal */}
      <div className="pointer-events-none absolute inset-0 z-[2]">
        <HeroScene3D active={!heroPaused} interactionRef={sceneInteractionRef} />
      </div>

      {/* Layer 2 (z-10): Foreground Editorial Brand Copy & Action Buttons */}
      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-col justify-start px-6 pt-28 pb-8 pointer-events-none lg:justify-center lg:px-10 lg:pt-16 lg:pb-14">
        <div className="pointer-events-auto max-w-xl lg:max-w-[540px]">
          <div
            data-hover-text="true"
            className="flex flex-wrap items-center gap-3 text-xs font-medium tracking-[0.22em] uppercase text-[#A5DFFF]"
          >
            <span>{profile.brandName}</span>
          </div>

          <h1
            className="mt-4 font-display text-3xl font-extrabold leading-[1.05] tracking-tight text-[#F5FAFF] sm:text-5xl lg:text-[3.5rem]"
            style={{ textWrap: 'balance' }}
          >
            WE DON&apos;T JUST CREATE.{' '}
            <span className="text-[#35B9FF]">
              WE CREATE EXPERIENCES.
            </span>
          </h1>

          <p className="mt-4 max-w-md text-sm leading-relaxed text-[#A5DFFF]/85 sm:text-base">
            Cinematic visuals &amp; stories.
          </p>

          <div className="pointer-events-auto mt-7 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onExploreWork}
              className="inline-flex items-center gap-2.5 rounded-lg bg-[#087BCB] px-6 py-3.5 text-sm font-semibold tracking-wide text-[#F5FAFF] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#35B9FF]"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>EXPLORE WORK</span>
            </button>

            <button
              type="button"
              onClick={onHireStudio}
              className="inline-flex items-center gap-2 rounded-lg border border-[#35B9FF]/45 bg-[#103B70]/55 px-6 py-3.5 text-sm font-semibold tracking-wide text-[#F5FAFF] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#35B9FF]"
            >
              <span>CONTACT</span>
              <ArrowUpRight className="h-4 w-4 text-[#35B9FF]" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

interface HeroSectionProps {
  profile: StudioProfile;
  backdropImageUrl?: string;
  paused?: boolean;
  sharedCursorRef?: RefObject<SharedCursorState>;
  onLogoClick?: () => void;
  onExploreWork: () => void;
  onHireStudio: () => void;
}

const KEY_ROWS = [14, 14, 13, 12, 8];

export function HeroSection({
  profile,
  backdropImageUrl,
  paused = false,
  sharedCursorRef,
  onLogoClick,
  onExploreWork,
  onHireStudio,
}: HeroSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const stagePerspectiveRef = useRef<HTMLDivElement>(null);
  const zoomRigRef = useRef<HTMLDivElement>(null);
  const tiltRigRef = useRef<HTMLDivElement>(null);
  const lidRef = useRef<HTMLDivElement>(null);
  const lidOuterShellRef = useRef<HTMLDivElement>(null);
  const lidTopWallRef = useRef<HTMLDivElement>(null);
  const lidLeftWallRef = useRef<HTMLDivElement>(null);
  const lidRightWallRef = useRef<HTMLDivElement>(null);
  const deckRef = useRef<HTMLDivElement>(null);
  const deckFrontWallRef = useRef<HTMLDivElement>(null);
  const deckLeftWallRef = useRef<HTMLDivElement>(null);
  const deckRightWallRef = useRef<HTMLDivElement>(null);
  const bezelFrameRef = useRef<HTMLDivElement>(null);
  const bezelHairlineRef = useRef<HTMLDivElement>(null);
  const bezelMetaRef = useRef<HTMLDivElement>(null);
  const screenViewportRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const scrollCueRef = useRef<HTMLDivElement>(null);

  // Layer 2: Perfectly aligned Windows laptop twin stage revealed strictly inside circular cursor lens
  const windowsRevealClipRef = useRef<HTMLDivElement>(null);
  const windowsStagePerspectiveRef = useRef<HTMLDivElement>(null);
  const windowsZoomRigRef = useRef<HTMLDivElement>(null);
  const windowsTiltRigRef = useRef<HTMLDivElement>(null);
  const windowsLidRef = useRef<HTMLDivElement>(null);
  const windowsLidOuterShellRef = useRef<HTMLDivElement>(null);
  const windowsLidTopWallRef = useRef<HTMLDivElement>(null);
  const windowsLidLeftWallRef = useRef<HTMLDivElement>(null);
  const windowsLidRightWallRef = useRef<HTMLDivElement>(null);
  const windowsDeckRef = useRef<HTMLDivElement>(null);
  const windowsDeckFrontWallRef = useRef<HTMLDivElement>(null);
  const windowsDeckLeftWallRef = useRef<HTMLDivElement>(null);
  const windowsDeckRightWallRef = useRef<HTMLDivElement>(null);
  const sharedCursorLatestRef = useRef(sharedCursorRef);
  sharedCursorLatestRef.current = sharedCursorRef;

  const masterProgressRef = useRef(0);
  const needsUpdateRef = useRef(true);
  const viewportRef = useRef({ width: 1440, height: 900 });
  const lastInteractiveRef = useRef(false);
  const lastIframeDimRef = useRef('');
  const lastSentScrollRef = useRef(-1);

  const [screenInteractive, setScreenInteractive] = useState(false);

  const iframeSrc = useMemo(() => {
    if (typeof window === 'undefined') return '/?laptopScreen=1';
    return `${window.location.origin}/?laptopScreen=1`;
  }, []);

  useEffect(() => {
    iframeRef.current?.contentWindow?.postMessage(
      { type: '24cs-bg-paused', paused },
      window.location.origin,
    );
  }, [paused]);

  // Forward pointer movement over opened laptop screen (before fullscreen takeover) into iframe
  // so hovering the "24" icon inside the laptop triggers the circular image reveal immediately
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const onPointerMove = (e: PointerEvent) => {
      const screenEl = screenViewportRef.current;
      const win = iframeRef.current?.contentWindow;
      if (!screenEl || !win) return;

      const p = masterProgressRef.current;
      if (p < 0.12) return;

      const rect = screenEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const inside =
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom;
      const nx = (e.clientX - rect.left) / rect.width;
      const ny = (e.clientY - rect.top) / rect.height;

      win.postMessage(
        { type: '24cs-pointer', nx, ny, inside },
        window.location.origin,
      );
    };

    const onPointerLeave = () => {
      iframeRef.current?.contentWindow?.postMessage(
        { type: '24cs-pointer', nx: 0.72, ny: 0.5, inside: false },
        window.location.origin,
      );
    };

    section.addEventListener('pointermove', onPointerMove, { passive: true });
    section.addEventListener('pointerleave', onPointerLeave, { passive: true });
    return () => {
      section.removeEventListener('pointermove', onPointerMove);
      section.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  // Observe viewport size and drive 60fps CSS 3D laptop rig & live iframe zoom transforms
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const measure = () => {
      const w = Math.max(window.innerWidth || section.clientWidth, 320);
      const h = Math.max(window.innerHeight || section.clientHeight, 320);
      if (viewportRef.current.width !== w || viewportRef.current.height !== h) {
        viewportRef.current = { width: w, height: h };
        needsUpdateRef.current = true;
      }
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(section);
    window.addEventListener('resize', measure, { passive: true });

    let rafId = 0;

    const applyTransforms = () => {
      if (needsUpdateRef.current) {
        needsUpdateRef.current = false;
        const p = masterProgressRef.current;
        const { width, height } = viewportRef.current;
        const t = computeLaptopRigTransform(width, height, p);
        const isFullscreen = t.phase === 'fullscreen';

        const scaledScreenW = t.screenW * t.rigScale;
        const scaledScreenH = t.screenH * t.rigScale;
        const scaledBezelTop = t.bezelTop * t.rigScale;
        const scaledBezelSide = t.bezelSide * t.rigScale;
        const scaledBezelBottom = t.bezelBottom * t.rigScale;
        const scaledLidThick = t.lidThick * t.rigScale;
        const scaledBezelRadius = t.bezelRadius * t.rigScale;
        const singleIframeScale = Math.min(1, t.iframeBaseScale * t.rigScale);

        if (stagePerspectiveRef.current) {
          stagePerspectiveRef.current.style.perspective = isFullscreen ? 'none' : '1500px';
        }
        if (windowsStagePerspectiveRef.current) {
          windowsStagePerspectiveRef.current.style.perspective = isFullscreen ? 'none' : '1500px';
        }

        const applyZoomRig = (el: HTMLDivElement | null) => {
          if (!el) return;
          if (isFullscreen) {
            el.style.left = '0';
            el.style.top = '0';
            el.style.width = '100%';
            el.style.height = '100%';
            el.style.transformStyle = 'flat';
            el.style.transform = 'none';
          } else {
            el.style.left = '50%';
            el.style.top = '50%';
            el.style.width = `${scaledScreenW.toFixed(2)}px`;
            el.style.height = `${scaledScreenH.toFixed(2)}px`;
            el.style.transformStyle = 'preserve-3d';
            el.style.transform = `translate3d(-50%, calc(-50% + ${t.rigTranslateY.toFixed(2)}px), 0)`;
          }
        };
        applyZoomRig(zoomRigRef.current);
        applyZoomRig(windowsZoomRigRef.current);

        const applyTiltRig = (el: HTMLDivElement | null) => {
          if (!el) return;
          if (isFullscreen) {
            el.style.transformStyle = 'flat';
            el.style.transform = 'none';
          } else {
            el.style.transformStyle = 'preserve-3d';
            el.style.transformOrigin = `50% calc(100% + ${scaledBezelBottom.toFixed(2)}px)`;
            el.style.transform = `rotateX(${t.rigTiltX.toFixed(3)}deg)`;
          }
        };
        applyTiltRig(tiltRigRef.current);
        applyTiltRig(windowsTiltRigRef.current);

        const lidOffsetY = -2 * (1 - t.zoomProgress);
        const applyLid = (el: HTMLDivElement | null) => {
          if (!el) return;
          if (isFullscreen) {
            el.style.top = '0';
            el.style.left = '0';
            el.style.right = '0';
            el.style.bottom = '0';
            el.style.transformStyle = 'flat';
            el.style.transform = 'none';
          } else {
            el.style.top = `${(-scaledBezelTop).toFixed(2)}px`;
            el.style.left = `${(-scaledBezelSide).toFixed(2)}px`;
            el.style.right = `${(-scaledBezelSide).toFixed(2)}px`;
            el.style.bottom = `${(-scaledBezelBottom).toFixed(2)}px`;
            el.style.transformStyle = 'preserve-3d';
            el.style.transform = `translateY(${lidOffsetY.toFixed(2)}px) rotateX(${t.lidAngleDeg.toFixed(3)}deg)`;
          }
        };
        applyLid(lidRef.current);
        applyLid(windowsLidRef.current);

        const applyOuterShell = (el: HTMLDivElement | null) => {
          if (!el) return;
          el.style.transform = `rotateY(180deg) translateZ(${scaledLidThick.toFixed(2)}px)`;
          el.style.opacity = isFullscreen ? '0' : String(t.bezelOpacity.toFixed(3));
          el.style.visibility = isFullscreen ? 'hidden' : 'visible';
        };
        applyOuterShell(lidOuterShellRef.current);
        applyOuterShell(windowsLidOuterShellRef.current);

        const applyLidWalls = (
          topEl: HTMLDivElement | null,
          leftEl: HTMLDivElement | null,
          rightEl: HTMLDivElement | null,
        ) => {
          if (topEl) {
            topEl.style.height = `${scaledLidThick.toFixed(2)}px`;
            topEl.style.opacity = isFullscreen ? '0' : String(t.bezelOpacity.toFixed(3));
          }
          if (leftEl) {
            leftEl.style.width = `${scaledLidThick.toFixed(2)}px`;
            leftEl.style.opacity = isFullscreen ? '0' : String(t.bezelOpacity.toFixed(3));
          }
          if (rightEl) {
            rightEl.style.width = `${scaledLidThick.toFixed(2)}px`;
            rightEl.style.opacity = isFullscreen ? '0' : String(t.bezelOpacity.toFixed(3));
          }
        };
        applyLidWalls(lidTopWallRef.current, lidLeftWallRef.current, lidRightWallRef.current);
        applyLidWalls(
          windowsLidTopWallRef.current,
          windowsLidLeftWallRef.current,
          windowsLidRightWallRef.current,
        );

        const applyDeck = (
          el: HTMLDivElement | null,
          frontEl: HTMLDivElement | null,
          leftEl: HTMLDivElement | null,
          rightEl: HTMLDivElement | null,
        ) => {
          if (el) {
            el.style.top = `calc(100% + ${scaledBezelBottom.toFixed(2)}px)`;
            el.style.left = `${(-scaledBezelSide).toFixed(2)}px`;
            el.style.width = `${t.chassisW}px`;
            el.style.height = `${t.chassisD}px`;
            el.style.transformOrigin = 'top left';
            el.style.transform = `rotateX(90deg) scale3d(${t.rigScale.toFixed(5)}, ${t.rigScale.toFixed(5)}, ${t.rigScale.toFixed(5)})`;
            el.style.opacity = isFullscreen ? '0' : String(t.deckOpacity.toFixed(3));
            el.style.visibility = isFullscreen || t.deckOpacity <= 0.01 ? 'hidden' : 'visible';
          }
          if (frontEl) frontEl.style.height = `${t.deckThick.toFixed(2)}px`;
          if (leftEl) leftEl.style.width = `${t.deckThick.toFixed(2)}px`;
          if (rightEl) rightEl.style.width = `${t.deckThick.toFixed(2)}px`;
        };
        applyDeck(
          deckRef.current,
          deckFrontWallRef.current,
          deckLeftWallRef.current,
          deckRightWallRef.current,
        );
        applyDeck(
          windowsDeckRef.current,
          windowsDeckFrontWallRef.current,
          windowsDeckLeftWallRef.current,
          windowsDeckRightWallRef.current,
        );

        if (bezelFrameRef.current) {
          if (isFullscreen) {
            bezelFrameRef.current.style.padding = '0px';
            bezelFrameRef.current.style.borderRadius = '0px';
            bezelFrameRef.current.style.transform = 'none';
          } else {
            bezelFrameRef.current.style.padding = `${scaledBezelTop.toFixed(2)}px ${scaledBezelSide.toFixed(2)}px ${scaledBezelBottom.toFixed(2)}px ${scaledBezelSide.toFixed(2)}px`;
            bezelFrameRef.current.style.borderRadius = `${scaledBezelRadius.toFixed(2)}px`;
            bezelFrameRef.current.style.transform = 'translateZ(2px)';
          }
        }

        if (bezelHairlineRef.current) {
          bezelHairlineRef.current.style.opacity = isFullscreen ? '0' : String(t.bezelOpacity.toFixed(3));
          bezelHairlineRef.current.style.borderRadius = isFullscreen ? '0px' : `${scaledBezelRadius.toFixed(2)}px`;
        }

        if (bezelMetaRef.current) {
          bezelMetaRef.current.style.opacity = isFullscreen ? '0' : String(t.bezelOpacity.toFixed(3));
        }

        if (screenViewportRef.current) {
          const innerRadius = isFullscreen ? 0 : Math.max(0, scaledBezelRadius - 4);
          screenViewportRef.current.style.borderRadius = `${innerRadius.toFixed(2)}px`;
        }

        if (iframeRef.current) {
          if (isFullscreen) {
            lastIframeDimRef.current = '100%x100%';
            iframeRef.current.style.width = '100%';
            iframeRef.current.style.height = '100%';
            iframeRef.current.style.transform = 'none';
          } else {
            const dimKey = `${t.iframeW}x${t.iframeH}`;
            if (dimKey !== lastIframeDimRef.current) {
              lastIframeDimRef.current = dimKey;
              iframeRef.current.style.width = `${t.iframeW}px`;
              iframeRef.current.style.height = `${t.iframeH}px`;
            }
            iframeRef.current.style.transform = `scale(${singleIframeScale.toFixed(5)})`;
          }

          if (Math.abs(p - lastSentScrollRef.current) > 0.002) {
            lastSentScrollRef.current = p;
            iframeRef.current.contentWindow?.postMessage(
              { type: '24cs-scroll', progress: p },
              window.location.origin,
            );
          }
        }

        if (scrollCueRef.current) {
          scrollCueRef.current.style.opacity = isFullscreen ? '0' : String(t.scrollPromptOpacity.toFixed(3));
        }

        if (t.screenInteractive !== lastInteractiveRef.current) {
          lastInteractiveRef.current = t.screenInteractive;
          setScreenInteractive(t.screenInteractive);
        }

        section.dataset.heroPhase = t.phase;
        section.dataset.lidAngle = t.lidAngleDeg.toFixed(1);
        section.dataset.sequenceProgress = p.toFixed(3);
      }

      // Sync circular reveal clip-path for Layer 2 (Windows laptop) every frame in exact lockstep with glass cursor
      if (windowsRevealClipRef.current) {
        const cursor = sharedCursorLatestRef.current?.current;
        const sectionRect = section.getBoundingClientRect();
        const reveal = computeLaptopRevealClip({
          cursorX: cursor?.x ?? -200,
          cursorY: cursor?.y ?? -200,
          cursorVisible: Boolean(cursor?.visible),
          sectionRect,
          radiusPx: GLOBAL_CURSOR_RADIUS_PX,
          isFullscreen: masterProgressRef.current >= 0.88,
        });
        windowsRevealClipRef.current.style.clipPath = reveal.clipPath;
        windowsRevealClipRef.current.style.setProperty('-webkit-clip-path', reveal.clipPath);
        windowsRevealClipRef.current.style.visibility = reveal.active ? 'visible' : 'hidden';
        windowsRevealClipRef.current.dataset.revealActive = reveal.active ? 'true' : 'false';
      }

      rafId = window.requestAnimationFrame(applyTransforms);
    };

    rafId = window.requestAnimationFrame(applyTransforms);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  // GSAP ScrollTrigger pin & smooth bidirectional scroll-to-progress scrub (opens down, folds back up)
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      masterProgressRef.current = 1;
      needsUpdateRef.current = true;
      return;
    }

    const mm = gsap.matchMedia();

    const createHeroPin = (scrollDistance: number) => {
      ScrollTrigger.create({
        trigger: section,
        start: 'top top',
        end: `+=${scrollDistance}`,
        pin: true,
        scrub: 0.12,
        anticipatePin: 1,
        refreshPriority: 10,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          masterProgressRef.current = self.progress;
          needsUpdateRef.current = true;
        },
      });
    };

    mm.add('(min-width: 768px)', () => createHeroPin(2500));
    mm.add('(max-width: 767px)', () => createHeroPin(1800));

    const refreshId = window.requestAnimationFrame(() => {
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
    });

    return () => {
      window.cancelAnimationFrame(refreshId);
      mm.revert();
    };
  }, []);

  void backdropImageUrl;
  void onExploreWork;

  return (
    <section
      id="home"
      ref={sectionRef}
      data-testid="hero-section"
      data-hero-phase="closed"
      data-lid-angle="-89.5"
      data-sequence-progress="0.000"
      className="relative h-screen w-full overflow-hidden bg-[#061426] select-none"
    >
      {/* Top Header Brand & Hire Studio CTA — pinned ONLY inside Home section; disappears upon entering About */}
      <header
        data-testid="top-brand-bar"
        className="pointer-events-none absolute top-0 left-0 right-0 z-40"
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:px-6 lg:px-10">
          <a
            href="#home"
            aria-label="24 CREATIVE SPACE"
            data-testid="navbar-brand-link"
            data-cursor-reveal="ignore"
            onClick={(e) => {
              e.preventDefault();
              onLogoClick?.();
            }}
            className="pointer-events-auto flex items-center gap-2.5 font-display text-xs font-extrabold tracking-tight text-[#F5FAFF] whitespace-nowrap shrink-0 sm:text-base focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#35B9FF]"
          >
            <BrandLogo24 alt="" className="h-7 w-auto sm:h-9" testId="navbar-brand-logo" />
            <span data-reveal-text="true">CREATIVE SPACE</span>
          </a>

          <button
            type="button"
            data-testid="navbar-hire-button"
            onClick={onHireStudio}
            className="pointer-events-auto inline-flex items-center justify-center rounded-lg bg-[#087BCB] px-3.5 py-2 text-xs font-semibold tracking-wide text-[#F5FAFF] whitespace-nowrap shrink-0 sm:px-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#35B9FF]"
          >
            Hire Studio
          </button>
        </div>
      </header>

      {/* 3D CSS Perspective Stage (NO overflow-hidden or filter on preserve-3d chain) */}
      <div
        ref={stagePerspectiveRef}
        className="absolute inset-0 z-10"
        style={{
          perspective: '1500px',
          perspectiveOrigin: '50% 50%',
        }}
      >
        {/* Screen-Centered Zoom & Vertical Positioning Wrapper */}
        <div
          ref={zoomRigRef}
          data-testid="laptop-zoom-rig"
          className="absolute left-1/2 top-1/2"
          style={{
            transformStyle: 'preserve-3d',
            transformOrigin: 'center center',
            transform: 'translate3d(-50%, -50%, 0) scale(1)',
          }}
        >
          {/* Whole Laptop Assembly Tilt Rig (pivoting around shared hinge line) */}
          <div
            ref={tiltRigRef}
            className="relative h-full w-full"
            style={{
              transformStyle: 'preserve-3d',
              transform: 'rotateX(-22deg)',
            }}
          >
            {/* Base Keyboard Chassis Deck */}
            <div
              ref={deckRef}
              aria-hidden="true"
              className="pointer-events-none absolute rounded-b-2xl rounded-t-md border border-[#35B9FF]/20"
              style={{
                transformStyle: 'preserve-3d',
                transformOrigin: 'top center',
                transform: 'rotateX(90deg)',
                background:
                  'linear-gradient(180deg, #0D203A 0%, #09172B 55%, #061120 100%)',
                boxShadow:
                  'inset 0 1px 0 rgba(165, 223, 255, 0.16), 0 30px 60px rgba(0, 0, 0, 0.65)',
              }}
            >
              {/* Speaker Grilles & Recessed Backlit Keyboard Well */}
              <div className="mx-auto flex h-full w-[88%] flex-col items-center justify-between py-4 sm:py-5">
                {/* Backlit Chiclet Keys Grid */}
                <div className="flex w-full flex-col gap-1.5 rounded-lg border border-[#35B9FF]/15 bg-[#050F1E]/90 p-2.5 shadow-inner sm:p-3">
                  {KEY_ROWS.map((count, rowIdx) => (
                    <div key={rowIdx} className="flex w-full gap-1">
                      {Array.from({ length: count }).map((_, keyIdx) => {
                        const isSpace = rowIdx === KEY_ROWS.length - 1 && keyIdx === 3;
                        return (
                          <span
                            key={keyIdx}
                            className={`h-2.5 rounded-[2px] border border-[#35B9FF]/15 bg-[#102644]/90 sm:h-3 ${
                              isSpace ? 'flex-[5]' : 'flex-1'
                            }`}
                          />
                        );
                      })}
                    </div>
                  ))}
                </div>

                {/* Multi-Touch Glass Trackpad */}
                <div className="h-[30%] w-[38%] rounded-md border border-[#35B9FF]/20 bg-[#081629]/85 shadow-inner" />
              </div>

              {/* Front Metallic Unibody Lip Wall (extends downward by physical deckThick) */}
              <div
                ref={deckFrontWallRef}
                className="absolute bottom-0 left-1 right-1 rounded-b-md border-b border-[#35B9FF]/30"
                style={{
                  height: 26,
                  transformOrigin: 'bottom center',
                  transform: 'rotateX(90deg)',
                  background:
                    'linear-gradient(90deg, #071528 0%, #174075 50%, #071528 100%)',
                }}
              >
                <div className="mx-auto mt-[2px] h-1.5 w-16 rounded-b-full bg-[#040B16]" />
              </div>

              {/* Left Metallic Base Unibody Wall */}
              <div
                ref={deckLeftWallRef}
                className="absolute top-1 bottom-1 left-0 border-l border-[#35B9FF]/20"
                style={{
                  width: 26,
                  transformOrigin: 'right center',
                  transform: 'translateX(-100%) rotateY(-90deg)',
                  background: 'linear-gradient(180deg, #0D2340 0%, #071324 100%)',
                }}
              />

              {/* Right Metallic Base Unibody Wall */}
              <div
                ref={deckRightWallRef}
                className="absolute top-1 bottom-1 right-0 border-r border-[#35B9FF]/20"
                style={{
                  width: 26,
                  transformOrigin: 'left center',
                  transform: 'translateX(100%) rotateY(90deg)',
                  background: 'linear-gradient(180deg, #0D2340 0%, #071324 100%)',
                }}
              />
            </div>

            {/* Hinged Display Lid Assembly (Back Metallic Shell + Extruded Thickness Edges + Live Homepage Screen) */}
            <div
              ref={lidRef}
              data-testid="laptop-lid"
              className="absolute"
              style={{
                transformStyle: 'preserve-3d',
                transformOrigin: 'bottom center',
                transform: 'translateY(-2px) rotateX(-90deg)',
              }}
            >
              {/* Lid Front/Top Thickness Wall */}
              <div
                ref={lidTopWallRef}
                aria-hidden="true"
                className="pointer-events-none absolute left-1 right-1 border-t border-[#35B9FF]/35"
                style={{
                  bottom: '100%',
                  height: 14,
                  transformOrigin: 'bottom center',
                  transform: 'rotateX(90deg)',
                  background: 'linear-gradient(90deg, #091B33 0%, #1C4D8B 50%, #091B33 100%)',
                }}
              />

              {/* Lid Left Thickness Wall */}
              <div
                ref={lidLeftWallRef}
                aria-hidden="true"
                className="pointer-events-none absolute top-1 bottom-1 left-0 border-l border-[#35B9FF]/25"
                style={{
                  width: 14,
                  transformOrigin: 'right center',
                  transform: 'translateX(-100%) rotateY(-90deg)',
                  background: 'linear-gradient(180deg, #102B4F 0%, #08182E 100%)',
                }}
              />

              {/* Lid Right Thickness Wall */}
              <div
                ref={lidRightWallRef}
                aria-hidden="true"
                className="pointer-events-none absolute top-1 bottom-1 right-0 border-r border-[#35B9FF]/25"
                style={{
                  width: 14,
                  transformOrigin: 'left center',
                  transform: 'translateX(100%) rotateY(90deg)',
                  background: 'linear-gradient(180deg, #102B4F 0%, #08182E 100%)',
                }}
              />

              {/* OUTER BACK COVER SHELL (visible when laptop is closed at 0% scroll) */}
              <div
                ref={lidOuterShellRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-[14px] border border-[#35B9FF]/30"
                style={{
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                  transform: 'rotateY(180deg) translateZ(14px)',
                  background:
                    'linear-gradient(155deg, #163968 0%, #0D2240 42%, #071426 100%)',
                  boxShadow:
                    'inset 0 1px 1px rgba(165, 223, 255, 0.25), inset 0 -2px 10px rgba(6, 20, 38, 0.85), 0 24px 60px rgba(0, 0, 0, 0.72)',
                }}
              >
                <div
                  className="pointer-events-none absolute inset-0 rounded-[14px] opacity-40"
                  style={{
                    background:
                      'linear-gradient(115deg, rgba(165, 223, 255, 0.14) 0%, rgba(53, 185, 255, 0.04) 38%, rgba(6, 20, 38, 0) 68%)',
                  }}
                />

                {/* Upright Apple Brand Logo on Closed Lid (rotateZ(180deg) corrects X/Y orientation) */}
                <div className="relative flex items-center justify-center">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute h-16 w-16 rounded-full bg-[#A5DFFF]/25 blur-xl sm:h-20 sm:w-20"
                  />
                  <img
                    src="/assets/aistudio/image_c9369440.png"
                    alt="Apple brand logo"
                    className="relative h-14 w-14 select-none object-contain opacity-90 mix-blend-screen sm:h-16 sm:w-16"
                    style={{
                      transform: 'rotateZ(180deg)',
                      filter: 'invert(1) contrast(2)',
                    }}
                    draggable={false}
                  />
                </div>

                <div className="absolute top-0 left-6 right-6 h-[2px] rounded-full bg-gradient-to-r from-transparent via-[#35B9FF]/60 to-transparent" />
              </div>

              {/* INNER DISPLAY FACE (opens smoothly to reveal the actual live website homepage) */}
              <div
                ref={bezelFrameRef}
                className="relative h-full w-full"
                style={{
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                  transform: 'translateZ(2px)',
                }}
              >
                <div
                  ref={bezelHairlineRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 border border-[#35B9FF]/30 bg-[#061426]"
                  style={{
                    boxShadow:
                      'inset 0 0 0 1px rgba(165, 223, 255, 0.1), 0 24px 60px rgba(0, 0, 0, 0.7)',
                  }}
                />

                <div
                  ref={bezelMetaRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-20"
                >
                  <div className="absolute left-1/2 top-1.5 flex -translate-x-1/2 items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#103B70] ring-1 ring-[#35B9FF]/40" />
                    <span className="h-1 w-1 rounded-full bg-[#35B9FF]" />
                  </div>
                  <div className="absolute bottom-1 left-1/2 -translate-x-1/2">
                    <span className="font-mono text-[8px] tracking-[0.28em] uppercase text-[#A5DFFF]/65">
                      {profile.brandName}
                    </span>
                  </div>
                </div>

                {/* Live Homepage Iframe Screen Viewport */}
                <div
                  ref={screenViewportRef}
                  data-testid="laptop-screen-viewport"
                  className="relative z-10 h-full w-full overflow-hidden bg-[#061426]"
                >
                  <iframe
                    ref={iframeRef}
                    src={iframeSrc}
                    title="24 Creative Space Live Homepage"
                    data-testid="laptop-homepage-iframe"
                    scrolling="no"
                    tabIndex={screenInteractive ? 0 : -1}
                    className="block border-0 bg-[#061426]"
                    style={{
                      transformOrigin: 'top left',
                      pointerEvents: screenInteractive ? 'auto' : 'none',
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* LAYER 2: Perfectly Aligned Windows Laptop Appearance (revealed ONLY inside circular glass lens) */}
      <div
        ref={windowsRevealClipRef}
        data-testid="laptop-windows-reveal-stage"
        data-reveal-active="false"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
        style={{
          clipPath: 'circle(0px at -200px -200px)',
          visibility: 'hidden',
        }}
      >
        <div
          ref={windowsStagePerspectiveRef}
          className="absolute inset-0"
          style={{
            perspective: '1500px',
            perspectiveOrigin: '50% 50%',
          }}
        >
          <div
            ref={windowsZoomRigRef}
            className="absolute left-1/2 top-1/2"
            style={{
              transformStyle: 'preserve-3d',
              transformOrigin: 'center center',
              transform: 'translate3d(-50%, -50%, 0) scale(1)',
            }}
          >
            <div
              ref={windowsTiltRigRef}
              className="relative h-full w-full"
              style={{
                transformStyle: 'preserve-3d',
                transform: 'rotateX(-22deg)',
              }}
            >
              {/* Windows Electric Cobalt-Blue Metallic Base Chassis Deck */}
              <div
                ref={windowsDeckRef}
                className="pointer-events-none absolute rounded-b-2xl rounded-t-md border border-[#52C4FF]/55"
                style={{
                  transformStyle: 'preserve-3d',
                  transformOrigin: 'top center',
                  transform: 'rotateX(90deg)',
                  background:
                    'linear-gradient(180deg, #0E4BC4 0%, #093594 55%, #051F60 100%)',
                  boxShadow:
                    'inset 0 1px 0 rgba(145, 222, 255, 0.48), 0 30px 60px rgba(0, 60, 180, 0.5)',
                }}
              >
                <div className="mx-auto flex h-full w-[88%] flex-col items-center justify-between py-4 sm:py-5">
                  <div className="flex w-full flex-col gap-1.5 rounded-lg border border-[#52C4FF]/30 bg-[#051B4D]/90 p-2.5 shadow-inner sm:p-3">
                    {KEY_ROWS.map((count, rowIdx) => (
                      <div key={rowIdx} className="flex w-full gap-1">
                        {Array.from({ length: count }).map((_, keyIdx) => {
                          const isSpace = rowIdx === KEY_ROWS.length - 1 && keyIdx === 3;
                          return (
                            <span
                              key={keyIdx}
                              className={`h-2.5 rounded-[2px] border border-[#52C4FF]/25 bg-[#0C3585]/90 sm:h-3 ${
                                isSpace ? 'flex-[5]' : 'flex-1'
                              }`}
                            />
                          );
                        })}
                      </div>
                    ))}
                  </div>
                  <div className="h-[30%] w-[38%] rounded-md border border-[#52C4FF]/35 bg-[#072463]/90 shadow-inner" />
                </div>

                <div
                  ref={windowsDeckFrontWallRef}
                  className="absolute bottom-0 left-1 right-1 rounded-b-md border-b border-[#63D2FF]/70"
                  style={{
                    height: 26,
                    transformOrigin: 'bottom center',
                    transform: 'rotateX(90deg)',
                    background:
                      'linear-gradient(90deg, #072C82 0%, #248CFF 50%, #072C82 100%)',
                  }}
                >
                  <div className="mx-auto mt-[2px] h-1.5 w-16 rounded-b-full bg-[#04143B]" />
                </div>

                <div
                  ref={windowsDeckLeftWallRef}
                  className="absolute top-1 bottom-1 left-0 border-l border-[#52C4FF]/45"
                  style={{
                    width: 26,
                    transformOrigin: 'right center',
                    transform: 'translateX(-100%) rotateY(-90deg)',
                    background: 'linear-gradient(180deg, #1665E8 0%, #07256E 100%)',
                  }}
                />

                <div
                  ref={windowsDeckRightWallRef}
                  className="absolute top-1 bottom-1 right-0 border-r border-[#52C4FF]/45"
                  style={{
                    width: 26,
                    transformOrigin: 'left center',
                    transform: 'translateX(100%) rotateY(90deg)',
                    background: 'linear-gradient(180deg, #1665E8 0%, #07256E 100%)',
                  }}
                />
              </div>

              {/* Hinged Display Lid Assembly (Windows Back Panel + Metallic Electric-Blue Walls) */}
              <div
                ref={windowsLidRef}
                className="absolute"
                style={{
                  transformStyle: 'preserve-3d',
                  transformOrigin: 'bottom center',
                  transform: 'translateY(-2px) rotateX(-90deg)',
                }}
              >
                <div
                  ref={windowsLidTopWallRef}
                  className="pointer-events-none absolute left-1 right-1 border-t border-[#7EE0FF]/80"
                  style={{
                    bottom: '100%',
                    height: 14,
                    transformOrigin: 'bottom center',
                    transform: 'rotateX(90deg)',
                    background: 'linear-gradient(90deg, #093596 0%, #37A8FF 50%, #093596 100%)',
                  }}
                />

                <div
                  ref={windowsLidLeftWallRef}
                  className="pointer-events-none absolute top-1 bottom-1 left-0 border-l border-[#52C4FF]/55"
                  style={{
                    width: 14,
                    transformOrigin: 'right center',
                    transform: 'translateX(-100%) rotateY(-90deg)',
                    background: 'linear-gradient(180deg, #1F7CFF 0%, #082C7D 100%)',
                  }}
                />

                <div
                  ref={windowsLidRightWallRef}
                  className="pointer-events-none absolute top-1 bottom-1 right-0 border-r border-[#52C4FF]/55"
                  style={{
                    width: 14,
                    transformOrigin: 'left center',
                    transform: 'translateX(100%) rotateY(90deg)',
                    background: 'linear-gradient(180deg, #1F7CFF 0%, #082C7D 100%)',
                  }}
                />

                {/* WINDOWS OUTER BACK COVER SHELL (vibrant electric cobalt-blue metal aligned 1:1 with MacBook shell) */}
                <div
                  ref={windowsLidOuterShellRef}
                  data-testid="windows-laptop-outer-shell"
                  className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-[14px] border border-[#5ACAFF]/75"
                  style={{
                    backfaceVisibility: 'hidden',
                    WebkitBackfaceVisibility: 'hidden',
                    transform: 'rotateY(180deg) translateZ(14px)',
                    background:
                      'linear-gradient(160deg, #04194A 0%, #093BA4 36%, #1361E8 68%, #052062 100%)',
                    boxShadow:
                      'inset 0 1px 2px rgba(165, 232, 255, 0.58), inset 0 -2px 12px rgba(4, 24, 74, 0.9), 0 0 32px rgba(24, 145, 255, 0.45), 0 24px 60px rgba(0, 0, 0, 0.72)',
                  }}
                >
                  {/* Brushed cobalt aluminum micro-grain */}
                  <div
                    className="pointer-events-none absolute inset-0 rounded-[14px] opacity-60"
                    style={{
                      backgroundImage:
                        'repeating-linear-gradient(0deg, rgba(165, 228, 255, 0.03) 0px, rgba(165, 228, 255, 0.03) 1px, transparent 1px, transparent 3px)',
                    }}
                  />

                  {/* Specular blue light sweep matching Windows inspiration lid */}
                  <div
                    className="pointer-events-none absolute inset-0 rounded-[14px]"
                    style={{
                      background:
                        'radial-gradient(ellipse 84% 62% at 50% 62%, rgba(45, 165, 255, 0.34) 0%, rgba(14, 88, 214, 0.14) 54%, rgba(4, 20, 62, 0) 82%)',
                    }}
                  />

                  {/* Glowing front bevel contour line */}
                  <div className="pointer-events-none absolute bottom-3 left-1/4 right-1/4 h-[1px] bg-gradient-to-r from-transparent via-[#72D8FF]/45 to-transparent" />

                  {/* Upright Glowing Cyan-Blue Perspective 4-Pane Windows Logo aligned 1:1 with Apple Logo */}
                  <div className="relative flex items-center justify-center">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute h-16 w-16 rounded-full bg-[#1EA8FF]/28 blur-lg sm:h-20 sm:w-20"
                    />
                    <svg
                      data-testid="windows-lid-logo"
                      viewBox="0 0 64 64"
                      aria-hidden="true"
                      className="relative h-14 w-14 select-none sm:h-16 sm:w-16"
                      style={{
                        transform: 'rotateZ(180deg)',
                        filter:
                          'drop-shadow(0 0 4px rgba(105, 228, 255, 0.85)) drop-shadow(0 0 12px rgba(16, 152, 255, 0.55))',
                      }}
                    >
                      <defs>
                        <linearGradient id="win-electric-glow" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#9CEFFF" />
                          <stop offset="55%" stopColor="#38C8FF" />
                          <stop offset="100%" stopColor="#089BFF" />
                        </linearGradient>
                      </defs>
                      <polygon points="7,16 28.5,12.5 28.5,30 7,30" fill="url(#win-electric-glow)" />
                      <polygon points="33.5,11.8 57,8 57,30 33.5,30" fill="url(#win-electric-glow)" />
                      <polygon points="7,34 28.5,34 28.5,51.5 7,48" fill="url(#win-electric-glow)" />
                      <polygon points="33.5,34 57,34 57,56 33.5,52.2" fill="url(#win-electric-glow)" />
                    </svg>
                  </div>

                  <div className="absolute top-0 left-6 right-6 h-[2px] rounded-full bg-gradient-to-r from-transparent via-[#7BE0FF]/85 to-transparent" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Scroll Cue (initial closed laptop state only) */}
      <div
        ref={scrollCueRef}
        aria-hidden="true"
        className="pointer-events-none absolute bottom-7 left-1/2 z-30 flex -translate-x-1/2 flex-col items-center gap-1.5 text-[11px] font-medium tracking-[0.26em] uppercase text-[#A5DFFF]/85"
      >
        <span>Scroll to open</span>
        <ArrowDown className="h-3.5 w-3.5 animate-bounce text-[#35B9FF]" />
      </div>
    </section>
  );
}
