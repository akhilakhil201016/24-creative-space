import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  Film,
  Aperture,
  Sparkles,
  Volume2,
  VolumeX,
  Play,
  Pause,
} from 'lucide-react';
import type { StudioProfile } from '../types/portfolio';
import { ABOUT_REELS, computeAboutReelSequence } from '../utils/aboutReelsLogic';

gsap.registerPlugin(ScrollTrigger);

interface AboutSectionProps {
  profile: StudioProfile;
  paused?: boolean;
  onEditProfile: () => void;
}

export function AboutSection({
  profile,
  paused: backgroundPaused = false,
  onEditProfile,
}: AboutSectionProps) {
  void onEditProfile;

  const [activeIndex, setActiveIndex] = useState(0);
  const [muted, setMuted] = useState(true);
  const [userPaused, setUserPaused] = useState(false);
  const effectivePaused = userPaused || backgroundPaused;

  const aboutPinRef = useRef<HTMLDivElement>(null);
  const reelPinStageRef = useRef<HTMLDivElement>(null);
  const reelFrameWrapRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const videoRefs = useRef<Array<HTMLVideoElement | null>>([]);
  const lastActiveRef = useRef(0);

  const applyReelProgress = (progress: number) => {
    const seq = computeAboutReelSequence(progress, ABOUT_REELS.length);

    seq.cards.forEach((card, idx) => {
      const el = cardRefs.current[idx];
      if (!el) return;
      el.style.transform = `translate3d(0, ${card.translateYPercent.toFixed(2)}%, 0) scale(${card.scale.toFixed(4)})`;
      el.style.opacity = card.opacity.toFixed(3);
      el.style.zIndex = String(card.zIndex);
      el.style.pointerEvents = card.isActive ? 'auto' : 'none';
    });

    if (seq.activeIndex !== lastActiveRef.current) {
      lastActiveRef.current = seq.activeIndex;
      setActiveIndex(seq.activeIndex);
    }
  };

  // GSAP ScrollTrigger pinned one-after-one vertical reel sequence right inside the About left card
  useEffect(() => {
    const gridPinTarget = aboutPinRef.current;
    const mobilePinTarget = reelPinStageRef.current;
    if (!gridPinTarget || !mobilePinTarget) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    applyReelProgress(0);

    if (reducedMotion) {
      return;
    }

    const mm = gsap.matchMedia();

    mm.add('(min-width: 1024px)', () => {
      ScrollTrigger.create({
        trigger: gridPinTarget,
        start: 'top top',
        end: '+=3200',
        pin: true,
        pinSpacing: true,
        scrub: 0.35,
        anticipatePin: 1,
        refreshPriority: 5,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          applyReelProgress(self.progress);
        },
      });
    });

    mm.add('(max-width: 1023px)', () => {
      ScrollTrigger.create({
        trigger: mobilePinTarget,
        start: 'center center',
        end: '+=2400',
        pin: true,
        pinSpacing: true,
        scrub: 0.35,
        anticipatePin: 1,
        refreshPriority: 5,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          applyReelProgress(self.progress);
        },
      });
    });

    const refreshId = window.requestAnimationFrame(() => {
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
    });

    return () => {
      window.cancelAnimationFrame(refreshId);
      mm.revert();
    };
  }, []);

  // Auto-play ONLY the active reel; pause inactive reels and whenever modal pauses background
  useEffect(() => {
    videoRefs.current.forEach((vid, idx) => {
      if (!vid) return;
      vid.muted = muted;
      if (idx === activeIndex && !effectivePaused) {
        vid.play().catch(() => {});
      } else {
        vid.pause();
      }
    });
  }, [activeIndex, muted, effectivePaused]);

  return (
    <section
      id="about"
      className="relative overflow-x-clip border-t border-[#103B70]/50 bg-[#061426] pt-6 pb-12 lg:pt-8 lg:pb-12"
    >
      {/* Subtle architectural marquee ribbon */}
      <div className="mb-4 overflow-hidden border-y border-[#103B70]/60 bg-[#061426] py-3 lg:mb-6">
        <div className="flex w-max animate-studio-marquee gap-8 whitespace-nowrap text-xs font-medium tracking-[0.26em] uppercase text-[#A5DFFF]/70">
          <span data-reveal-text="true">24 CREATIVE SPACE</span>
          <span aria-hidden="true">·</span>
          <span data-reveal-text="true">REELS</span>
          <span aria-hidden="true">·</span>
          <span data-reveal-text="true">POSTERS</span>
          <span aria-hidden="true">·</span>
          <span data-reveal-text="true">BRANDING</span>
          <span aria-hidden="true">·</span>
          <span data-reveal-text="true">24 CREATIVE SPACE</span>
          <span aria-hidden="true">·</span>
          <span data-reveal-text="true">REELS</span>
          <span aria-hidden="true">·</span>
          <span data-reveal-text="true">POSTERS</span>
          <span aria-hidden="true">·</span>
          <span data-reveal-text="true">BRANDING</span>
        </div>
      </div>

      {/* Pinned About Stage: Scrolling 9:16 Reels Card on Left + Studio Philosophy on Right */}
      <div
        ref={aboutPinRef}
        data-testid="about-reels-showcase"
        data-active-reel-index={activeIndex}
        className="mx-auto flex max-w-7xl items-center px-6 py-6 lg:min-h-[calc(100vh-4rem)] lg:px-10 lg:py-8"
      >
        <div className="grid w-full grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Left Column: Vertical 9:16 Scrolling Reels Card */}
          <div className="lg:col-span-5">
            <div ref={reelPinStageRef} className="flex w-full justify-center">
              <div
                ref={reelFrameWrapRef}
                className="relative flex aspect-[9/16] h-[min(66vh,540px)] w-auto shrink-0 items-center justify-center lg:h-[min(74vh,640px)]"
              >
              <div
                data-testid="about-reels-viewport"
                className="relative h-full w-full overflow-hidden rounded-2xl border border-[#35B9FF]/30 bg-[#061426] shadow-[0_24px_70px_rgba(0,0,0,0.75)]"
              >
                {ABOUT_REELS.map((reel, idx) => (
                  <div
                    key={reel.id}
                    ref={(el) => {
                      cardRefs.current[idx] = el;
                    }}
                    data-testid={`about-reel-card-${idx}`}
                    className="absolute inset-0 h-full w-full will-change-transform"
                    style={{
                      opacity: idx === 0 ? 1 : 0,
                      transform:
                        idx === 0
                          ? 'translate3d(0, 0%, 0) scale(1)'
                          : 'translate3d(0, 108%, 0) scale(0.86)',
                      zIndex: idx === 0 ? 30 : 10,
                    }}
                  >
                    <video
                      ref={(el) => {
                        videoRefs.current[idx] = el;
                      }}
                      src={reel.videoUrl}
                      muted={muted}
                      loop
                      playsInline
                      preload="auto"
                      onLoadedMetadata={(e) => {
                        const vid = e.currentTarget;
                        if (vid.currentTime < 0.05 && idx === 2) {
                          vid.currentTime = 1.1;
                        }
                      }}
                      aria-label={`${reel.title} — ${reel.category}`}
                      className="h-full w-full object-cover"
                    />

                    {/* Subtle top/bottom vignette for crisp caption legibility */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(180deg, rgba(6,20,38,0.5) 0%, rgba(6,20,38,0) 20%, rgba(6,20,38,0) 70%, rgba(6,20,38,0.92) 100%)',
                      }}
                    />

                    <div className="pointer-events-none absolute bottom-4 left-4 right-4 flex items-end justify-between gap-2">
                      <div>
                        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-[#35B9FF]">
                          REEL {reel.indexLabel} / 0{ABOUT_REELS.length}
                        </span>
                        <p className="mt-0.5 font-display text-sm font-bold text-[#F5FAFF]">
                          {reel.title}
                        </p>
                      </div>

                      <div className="mb-1 flex items-center gap-1">
                        {ABOUT_REELS.map((dotReel, dotIdx) => (
                          <span
                            key={dotReel.id}
                            className={`h-1 rounded-full transition-all duration-200 ${
                              dotIdx === idx
                                ? 'w-4 bg-[#35B9FF]'
                                : 'w-1.5 bg-[#A5DFFF]/35'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                ))}

                {/* Compact Playback Controls on Frame Top-Right */}
                <div className="absolute top-3 right-3 z-40 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setUserPaused((prev) => !prev)}
                    aria-label={userPaused ? 'Play active reel' : 'Pause active reel'}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-[#35B9FF]/45 bg-[#061426]/85 text-[#F5FAFF] backdrop-blur-md"
                  >
                    {userPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMuted((prev) => !prev)}
                    aria-label={muted ? 'Unmute active reel' : 'Mute active reel'}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-[#35B9FF]/45 bg-[#061426]/85 text-[#F5FAFF] backdrop-blur-md"
                  >
                    {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>
            </div>
          </div>
          </div>

          {/* Right Column: Editorial Narrative */}
          <div className="flex flex-col justify-between lg:col-span-7">
            <div>
              <p className="text-xs font-semibold tracking-[0.22em] uppercase text-[#35B9FF]">
                01. About
              </p>

              <h2
                className="mt-4 font-display text-3xl font-extrabold leading-[1.08] tracking-tight text-[#F5FAFF] sm:text-4xl lg:text-5xl"
                style={{ textWrap: 'balance' }}
              >
                {profile.aboutHeading}
              </h2>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-[#A5DFFF]/85 sm:text-lg">
                {profile.aboutDescription}
              </p>
            </div>

            {/* Real Disciplines & Craft Pillars */}
            <div className="mt-10 grid grid-cols-1 gap-4 border-t border-[#103B70]/70 pt-8 sm:grid-cols-3">
              <div className="rounded-xl border border-[#103B70]/80 bg-[#061426] p-5 transition-colors hover:border-[#35B9FF]/60">
                <Film className="h-5 w-5 text-[#35B9FF]" />
                <h3 className="mt-3 font-display text-base font-bold text-[#F5FAFF]">
                  Film &amp; Rhythm
                </h3>
              </div>

              <div className="rounded-xl border border-[#103B70]/80 bg-[#061426] p-5 transition-colors hover:border-[#35B9FF]/60">
                <Aperture className="h-5 w-5 text-[#35B9FF]" />
                <h3 className="mt-3 font-display text-base font-bold text-[#F5FAFF]">
                  Key Art &amp; Posters
                </h3>
              </div>

              <div className="rounded-xl border border-[#103B70]/80 bg-[#061426] p-5 transition-colors hover:border-[#35B9FF]/60">
                <Sparkles className="h-5 w-5 text-[#35B9FF]" />
                <h3 className="mt-3 font-display text-base font-bold text-[#F5FAFF]">
                  Visual Direction
                </h3>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
