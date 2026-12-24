import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  Music,
  Pause,
  Play,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { DesignProject, VideoProject } from '../types/portfolio';
import {
  WORK_BRANDING_WORKS,
  WORK_POSTER_WORKS,
  WORK_REEL_WORKS,
  formatMediaTime,
  isAudioOnlyMedia,
  resolveLightboxIndicatorPlacement,
  resolveLongVideoItems,
  stepModalSlideIndex,
} from '../utils/worksTrackLogic';
import { DesignArtworkVisual } from './DesignArtworkVisual';
import { ProceduralMotionCanvas } from './ProceduralMotionCanvas';

interface LightboxModalProps {
  design: DesignProject | null;
  videos?: VideoProject[];
  onClose: () => void;
}

export function LightboxModal({ design, videos, onClose }: LightboxModalProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [reelMuted, setReelMuted] = useState(true);
  const [longPlaying, setLongPlaying] = useState(true);
  const [longMuted, setLongMuted] = useState(true);
  const [longTime, setLongTime] = useState(0);
  const [longDuration, setLongDuration] = useState(0);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const longVideoRef = useRef<HTMLVideoElement | null>(null);
  const longAudioRef = useRef<HTMLAudioElement | null>(null);
  const lastStepTimeRef = useRef(0);
  const wheelAccumRef = useRef(0);
  const touchStartYRef = useRef<number | null>(null);

  const isPosters = Boolean(design?.hasPosterWorks);
  const isReels = Boolean(design?.hasReelWorks);
  const isLongVideos = Boolean(design?.hasLongVideoWorks);
  const isBranding = Boolean(design?.hasBrandingWorks);
  const indicatorPlacement = resolveLightboxIndicatorPlacement(design?.id);
  const isBottomIndicator = indicatorPlacement === 'bottom';

  const longVideoItems = useMemo(() => resolveLongVideoItems(videos), [videos]);

  const totalItems = useMemo(() => {
    if (!design) return 0;
    if (isPosters) return WORK_POSTER_WORKS.length;
    if (isReels) return WORK_REEL_WORKS.length;
    if (isLongVideos) return longVideoItems.length;
    if (isBranding) return WORK_BRANDING_WORKS.length;
    return 1;
  }, [design, isPosters, isReels, isLongVideos, isBranding, longVideoItems.length]);

  const stepItem = useCallback(
    (delta: number) => {
      if (totalItems <= 1 || delta === 0) return;
      const nextDirection: 1 | -1 = delta > 0 ? 1 : -1;
      setDirection(nextDirection);
      setActiveIndex((prev) => stepModalSlideIndex(prev, delta, totalItems));
    },
    [totalItems],
  );

  useEffect(() => {
    if (!design) return;
    setActiveIndex(0);
    setDirection(1);
    setReelMuted(true);
    setLongPlaying(true);
    setLongMuted(true);
    setLongTime(0);
    setLongDuration(0);
    wheelAccumRef.current = 0;
    lastStepTimeRef.current = 0;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
          return;
        }
        onClose();
        return;
      }
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        stepItem(1);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        stepItem(-1);
      }
    };

    const onFullscreenChange = () => {
      setIsNativeFullscreen(Boolean(document.fullscreenElement));
    };

    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
    };
  }, [design, onClose, stepItem]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !design) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();

      if (totalItems <= 1) return;

      const dominantDelta =
        Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (Math.abs(dominantDelta) < 2) return;

      const now = performance.now();
      if (now - lastStepTimeRef.current < 240) return;

      wheelAccumRef.current += dominantDelta;
      if (Math.abs(wheelAccumRef.current) >= 22) {
        const dir = wheelAccumRef.current > 0 ? 1 : -1;
        wheelAccumRef.current = 0;
        lastStepTimeRef.current = now;
        stepItem(dir);
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        touchStartYRef.current = e.touches[0].clientY;
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      e.preventDefault();
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (touchStartYRef.current === null || e.changedTouches.length === 0) return;
      const diffY = touchStartYRef.current - e.changedTouches[0].clientY;
      touchStartYRef.current = null;
      if (Math.abs(diffY) >= 28) {
        stepItem(diffY > 0 ? 1 : -1);
      }
    };

    dialog.addEventListener('wheel', onWheel, { passive: false });
    dialog.addEventListener('touchstart', onTouchStart, { passive: true });
    dialog.addEventListener('touchmove', onTouchMove, { passive: false });
    dialog.addEventListener('touchend', onTouchEnd, { passive: true });

    return () => {
      dialog.removeEventListener('wheel', onWheel);
      dialog.removeEventListener('touchstart', onTouchStart);
      dialog.removeEventListener('touchmove', onTouchMove);
      dialog.removeEventListener('touchend', onTouchEnd);
    };
  }, [design, totalItems, stepItem]);

  const getActiveLongMediaEl = useCallback((): HTMLMediaElement | null => {
    return longVideoRef.current ?? longAudioRef.current;
  }, []);

  useEffect(() => {
    if (isReels && videoRef.current) {
      videoRef.current.currentTime = 0;
      videoRef.current.play().catch(() => {});
    }
    if (isLongVideos) {
      setLongTime(0);
      setLongDuration(0);
      setLongPlaying(true);
      const media = getActiveLongMediaEl();
      if (media) {
        media.currentTime = 0;
        media.muted = longMuted;
        media.play().catch(() => {
          setLongPlaying(false);
        });
      }
    }
  }, [isReels, isLongVideos, activeIndex, getActiveLongMediaEl]);

  useEffect(() => {
    if (isReels && videoRef.current) {
      videoRef.current.muted = reelMuted;
      if (!reelMuted) {
        videoRef.current.volume = 1;
        videoRef.current.play().catch(() => {});
      }
    }
  }, [isReels, activeIndex, reelMuted]);

  useEffect(() => {
    if (!isLongVideos) return;
    const media = getActiveLongMediaEl();
    if (!media) return;
    media.muted = longMuted;
    if (!longMuted) {
      media.volume = 1;
    }
  }, [isLongVideos, activeIndex, longMuted, getActiveLongMediaEl]);

  const handleToggleReelMusic = useCallback(() => {
    setReelMuted((prev) => {
      const nextMuted = !prev;
      const vid = videoRef.current;
      if (vid) {
        vid.muted = nextMuted;
        if (!nextMuted) {
          vid.volume = 1;
          vid.play().catch(() => {});
        }
      }
      return nextMuted;
    });
  }, []);

  const handleLongPlayToggle = useCallback(() => {
    const media = getActiveLongMediaEl();
    if (!media) {
      setLongPlaying((prev) => !prev);
      return;
    }
    if (media.paused) {
      media.play().then(() => setLongPlaying(true)).catch(() => {});
    } else {
      media.pause();
      setLongPlaying(false);
    }
  }, [getActiveLongMediaEl]);

  const handleLongStop = useCallback(() => {
    const media = getActiveLongMediaEl();
    if (media) {
      media.pause();
      media.currentTime = 0;
    }
    setLongTime(0);
    setLongPlaying(false);
  }, [getActiveLongMediaEl]);

  const handleLongSeek = useCallback(
    (nextSeconds: number) => {
      const clamped = Math.max(0, nextSeconds);
      setLongTime(clamped);
      const media = getActiveLongMediaEl();
      if (media) {
        media.currentTime = clamped;
      }
    },
    [getActiveLongMediaEl],
  );

  const handleLongMuteToggle = useCallback(() => {
    setLongMuted((prev) => {
      const nextMuted = !prev;
      const media = getActiveLongMediaEl();
      if (media) {
        media.muted = nextMuted;
        if (!nextMuted) {
          media.volume = 1;
          media.play().then(() => setLongPlaying(true)).catch(() => {});
        }
      }
      return nextMuted;
    });
  }, [getActiveLongMediaEl]);

  const handleLongFullscreenToggle = useCallback(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else if (typeof el.requestFullscreen === 'function') {
      el.requestFullscreen().catch(() => {});
    }
  }, []);

  if (!design) return null;

  const activePoster = WORK_POSTER_WORKS[activeIndex] ?? WORK_POSTER_WORKS[0];
  const activeReel = WORK_REEL_WORKS[activeIndex] ?? WORK_REEL_WORKS[0];
  const activeLongVideo = longVideoItems[activeIndex] ?? longVideoItems[0];
  const activeBranding = WORK_BRANDING_WORKS[activeIndex] ?? WORK_BRANDING_WORKS[0];
  const activeKey = isPosters
    ? activePoster.id
    : isReels
      ? activeReel.id
      : isLongVideos
        ? activeLongVideo.id
        : isBranding
          ? activeBranding.id
          : design.id;

  const longHasRealMedia = Boolean(isLongVideos && activeLongVideo?.videoUrl);
  const longIsAudioOnly = Boolean(
    longHasRealMedia && isAudioOnlyMedia(activeLongVideo?.videoUrl),
  );
  const longProgressPct =
    longDuration > 0 ? Math.min(100, Math.max(0, (longTime / longDuration) * 100)) : 0;

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={design.title}
      data-testid="section-lightbox-stage"
      data-section-id={design.id}
      data-active-index={activeIndex}
      data-total-items={totalItems}
      className={
        isLongVideos
          ? 'fixed inset-0 z-[80] flex flex-col overflow-hidden bg-black'
          : 'fixed inset-0 z-[80] flex items-center justify-center overflow-hidden bg-[#061426] p-6 sm:p-10'
      }
    >
      {/* Back Button Only */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Back"
        data-testid="lightbox-back-button"
        className={`fixed z-[90] inline-flex items-center gap-2 rounded-lg border border-[#35B9FF]/45 bg-[#103B70]/65 px-4 py-2.5 text-sm font-semibold text-[#F5FAFF] backdrop-blur-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#35B9FF] ${
          isLongVideos ? 'top-4 left-4 sm:top-5 sm:left-6' : 'top-5 left-5 sm:top-7 sm:left-7'
        }`}
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back</span>
      </button>

      {/* Top-Right Item Count & Active Indicator Dots (non-Long-Videos sections) */}
      {totalItems > 1 && !isBottomIndicator && (
        <div
          role="tablist"
          aria-label="Work items indicator"
          data-testid="lightbox-dot-indicator"
          data-placement={indicatorPlacement}
          data-cursor-reveal-subtree="ignore"
          className="fixed top-5 right-5 z-[90] flex h-10 items-center sm:top-7 sm:right-7"
        >
          {Array.from({ length: totalItems }).map((_, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={idx}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`Item ${idx + 1} of ${totalItems}`}
                data-testid={`lightbox-dot-${idx}`}
                onClick={() => {
                  if (idx === activeIndex) return;
                  setDirection(idx > activeIndex ? 1 : -1);
                  setActiveIndex(idx);
                }}
                className="flex items-center justify-center px-[3px] py-2 focus-visible:outline-2 focus-visible:outline-[#35B9FF]"
              >
                <span
                  className={`block h-1.5 rounded-full transition-all duration-200 ${
                    isActive ? 'w-5 bg-[#35B9FF]' : 'w-1.5 bg-white/35'
                  }`}
                />
              </button>
            );
          })}
        </div>
      )}

      {totalItems > 1 && (
        <>
          <button
            type="button"
            onClick={() => stepItem(-1)}
            disabled={activeIndex === 0}
            aria-label="Previous item"
            data-testid="lightbox-prev-button"
            data-cursor-reveal="ignore"
            className="fixed top-1/2 left-3 z-[90] flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#35B9FF]/30 bg-[#061426]/65 text-[#F5FAFF] backdrop-blur-md transition-opacity hover:border-[#35B9FF]/70 disabled:pointer-events-none disabled:opacity-20 sm:left-5"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => stepItem(1)}
            disabled={activeIndex >= totalItems - 1}
            aria-label="Next item"
            data-testid="lightbox-next-button"
            data-cursor-reveal="ignore"
            className="fixed top-1/2 right-3 z-[90] flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#35B9FF]/30 bg-[#061426]/65 text-[#F5FAFF] backdrop-blur-md transition-opacity hover:border-[#35B9FF]/70 disabled:pointer-events-none disabled:opacity-20 sm:right-5"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </>
      )}

      {/* Main Viewport: Full-Screen Edge-to-Edge for Long Videos; Centered Frame for others */}
      <div
        data-testid="poster-gallery-modal"
        className={
          isLongVideos
            ? 'relative flex min-h-0 w-full flex-1 items-center justify-center overflow-hidden bg-black'
            : 'relative flex h-full w-full max-w-6xl items-center justify-center overflow-hidden'
        }
      >
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={activeKey}
            custom={direction}
            initial={{ opacity: 0, y: direction * 44, scale: isLongVideos ? 1 : 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: direction * -44, scale: isLongVideos ? 1 : 0.97 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="flex h-full w-full items-center justify-center"
          >
            {isPosters && activePoster ? (
              <img
                data-testid="poster-featured-image"
                src={activePoster.imageUrl}
                alt={activePoster.title}
                draggable={false}
                className="max-h-[82vh] max-w-[88vw] select-none object-contain shadow-[0_28px_70px_rgba(0,0,0,0.68)]"
              />
            ) : isReels && activeReel ? (
              <div className="relative aspect-[9/16] h-[min(80vh,700px)] max-w-[88vw] overflow-hidden rounded-2xl bg-black shadow-[0_28px_70px_rgba(0,0,0,0.68)]">
                <video
                  ref={videoRef}
                  data-testid="reel-featured-video"
                  src={activeReel.videoUrl}
                  autoPlay
                  muted={reelMuted}
                  loop
                  playsInline
                  aria-label={activeReel.title}
                  className="h-full w-full object-cover"
                />

                <button
                  type="button"
                  onClick={handleToggleReelMusic}
                  aria-label={reelMuted ? 'Play reel music' : 'Mute reel music'}
                  aria-pressed={!reelMuted}
                  data-testid="reel-music-toggle"
                  data-cursor-reveal="ignore"
                  className={`absolute right-3.5 bottom-3.5 z-20 inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold backdrop-blur-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#35B9FF] ${
                    reelMuted
                      ? 'border-[#35B9FF]/45 bg-[#061426]/80 text-[#F5FAFF] hover:bg-[#103B70]/75'
                      : 'border-[#35B9FF] bg-[#103B70]/85 text-white'
                  }`}
                >
                  {reelMuted ? (
                    <>
                      <Music className="h-3.5 w-3.5 text-[#35B9FF]" />
                      <span>Play Music</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-3.5 w-3.5 text-[#35B9FF]" />
                      <span>Music On</span>
                    </>
                  )}
                </button>
              </div>
            ) : isLongVideos && activeLongVideo ? (
              <div
                data-testid="long-video-featured-stage"
                className="relative flex h-full w-full items-center justify-center overflow-hidden bg-black"
              >
                {longIsAudioOnly ? (
                  <div
                    data-testid="long-audio-featured-stage"
                    onClick={handleLongPlayToggle}
                    className="relative flex h-full w-full cursor-pointer flex-col items-center justify-center bg-[#061426] px-6 text-center"
                  >
                    <audio
                      ref={longAudioRef}
                      data-testid="long-video-featured-audio"
                      src={activeLongVideo.videoUrl}
                      autoPlay
                      loop
                      muted={longMuted}
                      preload="auto"
                      onLoadedMetadata={(e) => setLongDuration(e.currentTarget.duration || 0)}
                      onDurationChange={(e) => setLongDuration(e.currentTarget.duration || 0)}
                      onTimeUpdate={(e) => setLongTime(e.currentTarget.currentTime || 0)}
                      onPlay={() => setLongPlaying(true)}
                      onPause={() => setLongPlaying(false)}
                    />
                    <div className="relative flex h-28 w-28 items-center justify-center rounded-full border border-[#35B9FF]/45 bg-[#103B70]/35 shadow-[0_0_60px_rgba(53,185,255,0.22)]">
                      <Music className="h-11 w-11 text-[#35B9FF]" />
                    </div>
                    <h3 className="mt-7 font-display text-2xl font-bold tracking-tight text-[#F5FAFF] sm:text-3xl">
                      {activeLongVideo.title}
                    </h3>
                    <p className="mt-2 font-mono text-xs tracking-[0.2em] uppercase text-[#A5DFFF]/80">
                      Studio Audio Track (.aac) · {activeLongVideo.duration}
                    </p>
                  </div>
                ) : activeLongVideo.videoUrl ? (
                  <video
                    ref={longVideoRef}
                    data-testid="long-video-featured-video"
                    src={activeLongVideo.videoUrl}
                    poster={activeLongVideo.thumbnailUrl}
                    autoPlay
                    muted={longMuted}
                    loop
                    playsInline
                    preload="auto"
                    onClick={handleLongPlayToggle}
                    onLoadedMetadata={(e) => setLongDuration(e.currentTarget.duration || 0)}
                    onDurationChange={(e) => setLongDuration(e.currentTarget.duration || 0)}
                    onTimeUpdate={(e) => setLongTime(e.currentTarget.currentTime || 0)}
                    onPlay={() => setLongPlaying(true)}
                    onPause={() => setLongPlaying(false)}
                    aria-label={activeLongVideo.title}
                    className="h-full w-full cursor-pointer object-contain"
                  />
                ) : (
                  <ProceduralMotionCanvas
                    imageSrc={activeLongVideo.thumbnailUrl}
                    title={activeLongVideo.title}
                    playing={longPlaying}
                    className="h-full w-full object-cover"
                  />
                )}
              </div>
            ) : isBranding && activeBranding ? (
              <img
                data-testid="branding-featured-image"
                src={activeBranding.imageUrl}
                alt={activeBranding.title}
                draggable={false}
                className="max-h-[82vh] max-w-[88vw] select-none object-contain shadow-[0_28px_70px_rgba(0,0,0,0.68)]"
              />
            ) : (
              <div
                data-testid="section-featured-visual"
                className="h-[min(74vh,560px)] w-[min(86vw,520px)] overflow-hidden rounded-sm shadow-[0_28px_70px_rgba(0,0,0,0.68)]"
              >
                <DesignArtworkVisual
                  design={design}
                  className="h-full w-full object-contain"
                />
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Bottom Timeline & Stop/Play Control Bar Down of the Long Video */}
      {isLongVideos && activeLongVideo && (
        <div
          data-testid="long-video-bottom-bar"
          data-cursor-reveal-subtree="ignore"
          className="relative z-[90] shrink-0 w-full border-t border-[#35B9FF]/20 bg-[#061426]/95 px-4 pt-2.5 pb-3 backdrop-blur-md sm:px-8 sm:pt-3 sm:pb-4"
        >
          {/* Timeline Bar */}
          <div className="mx-auto flex max-w-6xl items-center gap-3">
            <input
              type="range"
              min={0}
              max={longDuration > 0 ? longDuration : 100}
              step={0.1}
              value={longDuration > 0 ? longTime : 0}
              disabled={!longHasRealMedia || longDuration <= 0}
              onChange={(e) => handleLongSeek(Number.parseFloat(e.target.value))}
              aria-label="Video timeline"
              data-testid="long-video-timeline"
              style={{
                background: `linear-gradient(to right, #35B9FF ${longProgressPct}%, rgba(255,255,255,0.22) ${longProgressPct}%)`,
              }}
              className="h-1.5 w-full cursor-pointer appearance-none rounded-full accent-white disabled:cursor-default disabled:opacity-45"
            />
            <span
              data-testid="long-video-time-readout"
              className="shrink-0 font-mono text-xs font-medium tabular-nums text-[#F5FAFF]/85"
            >
              {longHasRealMedia
                ? `${formatMediaTime(longTime)} / ${formatMediaTime(longDuration)}`
                : activeLongVideo.duration}
            </span>
          </div>

          {/* Stop Bar + Dots + Sound/Fullscreen Controls */}
          <div className="mx-auto mt-2.5 flex max-w-6xl items-center justify-between gap-2 sm:grid sm:grid-cols-3">
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={handleLongPlayToggle}
                aria-label={longPlaying ? 'Pause video' : 'Play video'}
                data-testid="long-video-play-toggle"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#35B9FF]/40 bg-[#103B70]/60 px-2.5 py-1.5 text-xs font-semibold text-[#F5FAFF] hover:border-[#35B9FF] focus-visible:outline-2 focus-visible:outline-[#35B9FF] sm:px-3"
              >
                {longPlaying ? (
                  <>
                    <Pause className="h-3.5 w-3.5 text-[#35B9FF]" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5 text-[#35B9FF]" />
                    <span>Play</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleLongStop}
                aria-label="Stop video"
                data-testid="long-video-stop-button"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#35B9FF]/40 bg-[#103B70]/45 px-2.5 py-1.5 text-xs font-semibold text-[#F5FAFF] hover:border-[#35B9FF] focus-visible:outline-2 focus-visible:outline-[#35B9FF] sm:px-3"
              >
                <Square className="h-3.5 w-3.5 text-[#35B9FF]" />
                <span>Stop</span>
              </button>
            </div>

            <div className="flex justify-center">
              {totalItems > 1 && (
                <div
                  role="tablist"
                  aria-label="Work items indicator"
                  data-testid="lightbox-dot-indicator"
                  data-placement={indicatorPlacement}
                  data-cursor-reveal-subtree="ignore"
                  className="flex items-center"
                >
                  {Array.from({ length: totalItems }).map((_, idx) => {
                    const isActive = idx === activeIndex;
                    return (
                      <button
                        key={idx}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        aria-label={`Item ${idx + 1} of ${totalItems}`}
                        data-testid={`lightbox-dot-${idx}`}
                        onClick={() => {
                          if (idx === activeIndex) return;
                          setDirection(idx > activeIndex ? 1 : -1);
                          setActiveIndex(idx);
                        }}
                        className="flex items-center justify-center px-[3px] py-1.5 focus-visible:outline-2 focus-visible:outline-[#35B9FF]"
                      >
                        <span
                          className={`block h-1.5 rounded-full transition-all duration-200 ${
                            isActive
                              ? 'w-6 bg-white'
                              : 'w-1.5 bg-white/50 hover:bg-white/80'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2">
              {longHasRealMedia && (
                <button
                  type="button"
                  onClick={handleLongMuteToggle}
                  aria-label={longMuted ? 'Unmute sound' : 'Mute sound'}
                  aria-pressed={!longMuted}
                  data-testid="long-video-mute-toggle"
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-[#35B9FF] ${
                    longMuted
                      ? 'border-[#35B9FF]/40 bg-[#103B70]/45 text-[#F5FAFF] hover:border-[#35B9FF]'
                      : 'border-[#35B9FF] bg-[#103B70]/85 text-white'
                  }`}
                >
                  {longMuted ? (
                    <>
                      <VolumeX className="h-3.5 w-3.5 text-[#35B9FF]" />
                      <span className="hidden sm:inline">Sound Off</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-3.5 w-3.5 text-[#35B9FF]" />
                      <span className="hidden sm:inline">Sound On</span>
                    </>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={handleLongFullscreenToggle}
                aria-label={isNativeFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                data-testid="long-video-fullscreen-toggle"
                className="inline-flex items-center justify-center rounded-lg border border-[#35B9FF]/40 bg-[#103B70]/45 p-1.5 text-[#F5FAFF] hover:border-[#35B9FF] focus-visible:outline-2 focus-visible:outline-[#35B9FF]"
              >
                {isNativeFullscreen ? (
                  <Minimize2 className="h-4 w-4 text-[#35B9FF]" />
                ) : (
                  <Maximize2 className="h-4 w-4 text-[#35B9FF]" />
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
