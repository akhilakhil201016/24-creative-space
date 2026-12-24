import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { DesignProject, LongVideoWorkItem, VideoProject } from '../types/portfolio';
import {
  WORK_BRANDING_WORKS,
  WORK_POSTER_WORKS,
  WORK_REEL_WORKS,
  WORK_STAGE_CARDS,
  computeWorksTrackLayout,
  isAudioOnlyMedia,
  resolveLongVideoItems,
} from '../utils/worksTrackLogic';
import { DesignArtworkVisual } from './DesignArtworkVisual';
import { ProceduralMotionCanvas } from './ProceduralMotionCanvas';

gsap.registerPlugin(ScrollTrigger);

interface DesignPortfolioSectionProps {
  designs?: DesignProject[];
  videos?: VideoProject[];
  paused?: boolean;
  onSelectDesign: (design: DesignProject) => void;
  onOpenManager?: () => void;
}

interface WorkBoxCardProps {
  card: DesignProject;
  displayOrder: number;
  paused: boolean;
  longVideoItems: readonly LongVideoWorkItem[];
  onSelect: () => void;
}

function WorkBoxCard({
  card,
  displayOrder,
  paused,
  longVideoItems,
  onSelect,
}: WorkBoxCardProps) {
  const videoRefs = useRef<Array<HTMLVideoElement | null>>([]);
  const longVideoRef = useRef<HTMLVideoElement | null>(null);
  const [hovered, setHovered] = useState(false);
  const [activeReelIdx, setActiveReelIdx] = useState(0);
  const [activePosterIdx, setActivePosterIdx] = useState(0);
  const [activeLongIdx, setActiveLongIdx] = useState(0);
  const [activeBrandingIdx, setActiveBrandingIdx] = useState(0);

  const isMonochrome = Boolean(card.isMonochromeBox);
  const isReelsCard = Boolean(card.hasReelWorks);
  const isPosterCard = Boolean(card.hasPosterWorks);
  const isLongVideoCard = Boolean(card.hasLongVideoWorks);
  const isBrandingCard = Boolean(card.hasBrandingWorks);
  const visualActive = hovered && !paused;

  // Cycle across all 4 reel works only while the Reels card is actively hovered and unpaused
  useEffect(() => {
    if (!isReelsCard || !visualActive || WORK_REEL_WORKS.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveReelIdx((prev) => (prev + 1) % WORK_REEL_WORKS.length);
    }, 3400);
    return () => window.clearInterval(timer);
  }, [isReelsCard, visualActive]);

  // Cycle across all 6 poster works only while the Poster card is actively hovered and unpaused
  useEffect(() => {
    if (!isPosterCard || !visualActive || WORK_POSTER_WORKS.length <= 1) return;
    const timer = window.setInterval(() => {
      setActivePosterIdx((prev) => (prev + 1) % WORK_POSTER_WORKS.length);
    }, 2200);
    return () => window.clearInterval(timer);
  }, [isPosterCard, visualActive]);

  // Cycle across all long video works only while the Long Videos card is actively hovered and unpaused
  useEffect(() => {
    if (!isLongVideoCard || !visualActive || longVideoItems.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveLongIdx((prev) => (prev + 1) % longVideoItems.length);
    }, 3400);
    return () => window.clearInterval(timer);
  }, [isLongVideoCard, visualActive, longVideoItems.length]);

  // Cycle across all branding works only while the Branding card is actively hovered and unpaused
  useEffect(() => {
    if (!isBrandingCard || !visualActive || WORK_BRANDING_WORKS.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveBrandingIdx((prev) => (prev + 1) % WORK_BRANDING_WORKS.length);
    }, 2200);
    return () => window.clearInterval(timer);
  }, [isBrandingCard, visualActive]);

  // Play active reel video only while hovered and background unpaused; pause immediately when paused/modal open or cursor leaves
  useEffect(() => {
    if (!isReelsCard) return;
    videoRefs.current.forEach((vid, idx) => {
      if (!vid) return;
      if (visualActive && idx === activeReelIdx) {
        vid.play().catch(() => {});
      } else {
        vid.pause();
      }
    });
  }, [isReelsCard, visualActive, activeReelIdx]);

  // Play active long video only while hovered and unpaused when an uploaded MP4 URL is present
  useEffect(() => {
    if (!isLongVideoCard) return;
    const vid = longVideoRef.current;
    if (!vid) return;
    if (visualActive) {
      vid.play().catch(() => {});
    } else {
      vid.pause();
    }
  }, [isLongVideoCard, visualActive, activeLongIdx]);

  const activeReel = WORK_REEL_WORKS[activeReelIdx] ?? WORK_REEL_WORKS[0];
  const activePoster = WORK_POSTER_WORKS[activePosterIdx] ?? WORK_POSTER_WORKS[0];
  const activeLong = longVideoItems[activeLongIdx] ?? longVideoItems[0];
  const activeBranding = WORK_BRANDING_WORKS[activeBrandingIdx] ?? WORK_BRANDING_WORKS[0];

  return (
    <article className="w-[272px] shrink-0 sm:w-[340px] lg:w-[420px]">
      <button
        type="button"
        aria-label={
          isPosterCard
            ? `${card.title} — ${WORK_POSTER_WORKS.length} poster works`
            : isReelsCard
              ? `${card.title} — ${WORK_REEL_WORKS.length} reel works`
              : isLongVideoCard
                ? `${card.title} — ${longVideoItems.length} long videos`
                : isBrandingCard
                  ? `${card.title} — ${WORK_BRANDING_WORKS.length} branding works`
                  : `${card.title} showcase`
        }
        data-cursor="View"
        data-cursor-reveal="ignore"
        data-testid={`work-card-${card.id}`}
        data-card-hovered={hovered ? 'true' : 'false'}
        onClick={onSelect}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocus={() => setHovered(true)}
        onBlur={() => setHovered(false)}
        className={`group relative flex h-[min(54vh,430px)] w-full flex-col overflow-hidden rounded-sm text-left transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#35B9FF] lg:h-[min(58vh,480px)] ${
          hovered ? 'bg-[#061426]' : 'bg-[#D6D8DC]'
        }`}
      >
        {/* Inner Visuals Layer (completely hidden when cursor is not hovering) */}
        <div
          aria-hidden={!hovered}
          className={`absolute inset-0 overflow-hidden transition-opacity duration-200 ${
            hovered ? 'visible opacity-100' : 'invisible opacity-0 pointer-events-none'
          }`}
        >
          {isPosterCard ? (
            <div className="relative h-full w-full bg-[#061426]">
              {WORK_POSTER_WORKS.map((poster, pIdx) => (
                <img
                  key={poster.id}
                  src={poster.imageUrl}
                  alt={poster.title}
                  aria-hidden={!hovered || pIdx !== activePosterIdx}
                  className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-300 ${
                    pIdx === activePosterIdx ? 'opacity-100' : 'pointer-events-none opacity-0'
                  }`}
                />
              ))}
            </div>
          ) : isReelsCard ? (
            <div className="relative h-full w-full bg-[#061426]">
              {WORK_REEL_WORKS.map((reel, rIdx) => (
                <video
                  key={reel.id}
                  ref={(el) => {
                    videoRefs.current[rIdx] = el;
                  }}
                  src={reel.videoUrl}
                  muted
                  loop
                  playsInline
                  preload="metadata"
                  aria-label={`${reel.title} — ${reel.category}`}
                  aria-hidden={!hovered || rIdx !== activeReelIdx}
                  className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${
                    rIdx === activeReelIdx ? 'opacity-100' : 'pointer-events-none opacity-0'
                  }`}
                />
              ))}
            </div>
          ) : isLongVideoCard && activeLong ? (
            <div className="relative h-full w-full bg-[#061426]">
              {activeLong.videoUrl && !isAudioOnlyMedia(activeLong.videoUrl) ? (
                <video
                  key={activeLong.id}
                  ref={longVideoRef}
                  src={activeLong.videoUrl}
                  poster={activeLong.thumbnailUrl}
                  muted
                  loop
                  playsInline
                  preload="auto"
                  aria-label={`${activeLong.title} — ${activeLong.duration}`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <ProceduralMotionCanvas
                  imageSrc={activeLong.thumbnailUrl}
                  title={activeLong.title}
                  playing={visualActive}
                  className="h-full w-full object-cover"
                />
              )}
            </div>
          ) : isBrandingCard ? (
            <div className="relative h-full w-full bg-[#061426]">
              {WORK_BRANDING_WORKS.map((brandItem, bIdx) => (
                <img
                  key={brandItem.id}
                  src={brandItem.imageUrl}
                  alt={brandItem.title}
                  aria-hidden={!hovered || bIdx !== activeBrandingIdx}
                  className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-300 ${
                    bIdx === activeBrandingIdx ? 'opacity-100' : 'pointer-events-none opacity-0'
                  }`}
                />
              ))}
            </div>
          ) : (
            <DesignArtworkVisual design={card} className="h-full w-full" />
          )}

          {/* Measured Contrast Scrim for Revealed Visuals */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background: isMonochrome
                ? 'linear-gradient(180deg, rgba(9,9,11,0.18) 0%, rgba(9,9,11,0.06) 42%, rgba(9,9,11,0.88) 84%, rgba(9,9,11,0.97) 100%)'
                : 'linear-gradient(180deg, rgba(6,20,38,0.72) 0%, rgba(6,20,38,0.18) 22%, rgba(6,20,38,0.08) 46%, rgba(6,20,38,0.92) 84%, rgba(6,20,38,0.98) 100%)',
            }}
          />

          {/* Revealed Visuals Foreground Content */}
          <div className="pointer-events-none absolute top-4 left-5 right-5 z-20 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span
                data-reveal-text="true"
                className={`font-mono text-xs font-semibold tabular-nums tracking-[0.2em] ${
                  isMonochrome ? 'text-white/80' : 'text-[#A5DFFF]/90'
                }`}
              >
                0{displayOrder}
              </span>
              {isPosterCard && (
                <>
                  <span aria-hidden="true" className="text-[#35B9FF]/60">
                    ·
                  </span>
                  <span className="font-mono text-[11px] font-medium tracking-wider uppercase text-[#35B9FF]">
                    {WORK_POSTER_WORKS.length} Posters
                  </span>
                </>
              )}
              {isReelsCard && (
                <>
                  <span aria-hidden="true" className="text-[#35B9FF]/60">
                    ·
                  </span>
                  <span className="font-mono text-[11px] font-medium tracking-wider uppercase text-[#35B9FF]">
                    {WORK_REEL_WORKS.length} Reels
                  </span>
                </>
              )}
              {isLongVideoCard && (
                <>
                  <span aria-hidden="true" className="text-[#35B9FF]/60">
                    ·
                  </span>
                  <span className="font-mono text-[11px] font-medium tracking-wider uppercase text-[#35B9FF]">
                    {longVideoItems.length} Long Videos
                  </span>
                </>
              )}
              {isBrandingCard && (
                <>
                  <span aria-hidden="true" className="text-[#35B9FF]/60">
                    ·
                  </span>
                  <span className="font-mono text-[11px] font-medium tracking-wider uppercase text-[#35B9FF]">
                    {WORK_BRANDING_WORKS.length} Brandings
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="pointer-events-none absolute bottom-0 left-0 right-0 z-20 p-6">
            {isPosterCard && activePoster && (
              <div className="mb-3 flex items-center justify-between gap-3">
                <span className="truncate font-mono text-[11px] font-medium tracking-wider uppercase text-[#35B9FF]">
                  {activePoster.indexLabel} / 0{WORK_POSTER_WORKS.length} · {activePoster.title}
                </span>
                <div className="flex shrink-0 items-center gap-1">
                  {WORK_POSTER_WORKS.map((p, pIdx) => (
                    <span
                      key={p.id}
                      className={`h-1 rounded-full transition-all duration-200 ${
                        pIdx === activePosterIdx
                          ? 'w-4 bg-[#35B9FF]'
                          : 'w-1.5 bg-white/30'
                      }`}
                    />
                  ))}
                </div>
              </div>
            )}

            {isReelsCard && activeReel && (
              <div className="mb-3 flex items-center justify-between gap-3">
                <span className="truncate font-mono text-[11px] font-medium tracking-wider uppercase text-[#35B9FF]">
                  {activeReel.indexLabel} / 0{WORK_REEL_WORKS.length} · {activeReel.title}
                </span>
                <div className="flex shrink-0 items-center gap-1">
                  {WORK_REEL_WORKS.map((r, rIdx) => (
                    <span
                      key={r.id}
                      className={`h-1 rounded-full transition-all duration-200 ${
                        rIdx === activeReelIdx
                          ? 'w-4 bg-[#35B9FF]'
                          : 'w-1.5 bg-white/30'
                      }`}
                    />
                  ))}
                </div>
              </div>
            )}

            {isLongVideoCard && activeLong && (
              <div className="mb-3 flex items-center justify-between gap-3">
                <span className="truncate font-mono text-[11px] font-medium tracking-wider uppercase text-[#35B9FF]">
                  {activeLong.indexLabel} / 0{longVideoItems.length} · {activeLong.title} ({activeLong.duration})
                </span>
                <div className="flex shrink-0 items-center gap-1">
                  {longVideoItems.map((lv, lIdx) => (
                    <span
                      key={lv.id}
                      className={`h-1 rounded-full transition-all duration-200 ${
                        lIdx === activeLongIdx
                          ? 'w-4 bg-[#35B9FF]'
                          : 'w-1.5 bg-white/30'
                      }`}
                    />
                  ))}
                </div>
              </div>
            )}

            {isBrandingCard && activeBranding && (
              <div className="mb-3 flex items-center justify-between gap-3">
                <span className="truncate font-mono text-[11px] font-medium tracking-wider uppercase text-[#35B9FF]">
                  {activeBranding.indexLabel} / 0{WORK_BRANDING_WORKS.length} · {activeBranding.title}
                </span>
                <div className="flex shrink-0 items-center gap-1">
                  {WORK_BRANDING_WORKS.map((bItem, bIdx) => (
                    <span
                      key={bItem.id}
                      className={`h-1 rounded-full transition-all duration-200 ${
                        bIdx === activeBrandingIdx
                          ? 'w-4 bg-[#35B9FF]'
                          : 'w-1.5 bg-white/30'
                      }`}
                    />
                  ))}
                </div>
              </div>
            )}

            <h3 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              {card.title}
            </h3>
          </div>
        </div>

        {/* Default Unhovered Plain Opaque Cover Box (hides visuals completely at rest) */}
        <div
          data-testid={`work-cover-${card.id}`}
          className={`pointer-events-none relative z-30 flex h-full w-full flex-col justify-between bg-[#D6D8DC] p-6 transition-opacity duration-200 ${
            hovered ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <div className="flex items-center justify-between">
            <span
              data-reveal-text="true"
              className="font-mono text-xs font-semibold tabular-nums tracking-[0.2em] text-[#09090B]/70"
            >
              0{displayOrder}
            </span>
          </div>

          <div>
            <h3 className="font-display text-2xl font-extrabold tracking-tight text-[#09090B] sm:text-3xl">
              {card.title}
            </h3>
          </div>
        </div>
      </button>
    </article>
  );
}

export function DesignPortfolioSection({
  designs: _designs,
  videos,
  paused = false,
  onSelectDesign,
  onOpenManager: _onOpenManager,
}: DesignPortfolioSectionProps) {
  void _designs;
  void _onOpenManager;

  const pinStageRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  const longVideoItems = useMemo(() => resolveLongVideoItems(videos), [videos]);

  const applyTrackProgress = useCallback((progress: number) => {
    progressRef.current = progress;
    const vw = window.innerWidth || 1440;
    const layout = computeWorksTrackLayout(progress, vw, WORK_STAGE_CARDS.length);

    if (trackRef.current) {
      trackRef.current.style.transform = `translate3d(${layout.currentX}px, 0, 0)`;
    }

    if (progressBarRef.current) {
      progressBarRef.current.style.transform = `scaleX(${Math.max(0.08, layout.progress)})`;
    }

    if (pinStageRef.current) {
      pinStageRef.current.dataset.worksProgress = layout.progress.toFixed(3);
      pinStageRef.current.dataset.worksTrackX = String(layout.currentX);
    }
  }, []);

  useEffect(() => {
    const stage = pinStageRef.current;
    if (!stage) return;

    const isReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setReducedMotion(isReduced);

    if (isReduced) {
      if (trackRef.current) {
        trackRef.current.style.transform = 'none';
      }
      return;
    }

    applyTrackProgress(0);

    const onResize = () => {
      applyTrackProgress(progressRef.current);
    };
    window.addEventListener('resize', onResize, { passive: true });

    const mm = gsap.matchMedia();

    const createWorksPin = (scrollDistance: number) => {
      ScrollTrigger.create({
        trigger: stage,
        start: 'top top',
        end: `+=${scrollDistance}`,
        pin: true,
        pinSpacing: true,
        scrub: 0.45,
        anticipatePin: 1,
        refreshPriority: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          applyTrackProgress(self.progress);
        },
        onRefresh: (self) => {
          applyTrackProgress(self.progress);
        },
      });
    };

    mm.add('(min-width: 1024px)', () => createWorksPin(2100));
    mm.add('(max-width: 1023px)', () => createWorksPin(1600));

    const refreshId = window.requestAnimationFrame(() => {
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
    });

    return () => {
      window.cancelAnimationFrame(refreshId);
      window.removeEventListener('resize', onResize);
      mm.revert();
    };
  }, [applyTrackProgress]);

  return (
    <div id="works-design" className="relative overflow-x-clip bg-[#061426]">
      <div
        ref={pinStageRef}
        data-testid="works-scroll-stage"
        data-works-progress="0.000"
        data-works-track-x="0"
        className="flex min-h-screen w-full flex-col justify-center overflow-hidden pt-20 pb-10 lg:pt-24 lg:pb-12"
      >
        {/* Clean Editorial Header */}
        <div className="mx-auto w-full max-w-7xl px-6 lg:px-10">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold tracking-[0.22em] uppercase text-[#35B9FF]">
                02. Works
              </p>
              <h2
                className="mt-2.5 font-display text-3xl font-extrabold tracking-tight text-[#F5FAFF] sm:text-4xl lg:text-5xl"
                style={{ textWrap: 'balance' }}
              >
                SELECTED WORKS.
              </h2>
            </div>

            <div className="hidden items-center gap-3 pb-1 sm:flex">
              <div className="h-[2px] w-20 overflow-hidden rounded-full bg-[#103B70]">
                <div
                  ref={progressBarRef}
                  className="h-full w-full origin-left bg-[#35B9FF] transition-transform duration-100"
                  style={{ transform: 'scaleX(0.08)' }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Horizontal Left-to-Right Scrolling 4-Card Track */}
        <div
          className={`mt-8 w-full lg:mt-10 ${
            reducedMotion ? 'overflow-x-auto px-6 pb-4 lg:px-10' : 'overflow-visible'
          }`}
        >
          <div
            ref={trackRef}
            data-testid="works-track"
            className="flex w-max items-stretch gap-[18px] sm:gap-[24px] lg:gap-[32px] will-change-transform"
          >
            {WORK_STAGE_CARDS.map((card, index) => (
              <WorkBoxCard
                key={card.id}
                card={card}
                displayOrder={WORK_STAGE_CARDS.length - index}
                paused={paused}
                longVideoItems={longVideoItems}
                onSelect={() => onSelectDesign(card)}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
