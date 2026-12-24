import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Play, Pause, Volume2, VolumeX, Upload } from 'lucide-react';
import type { StudioProfile } from '../types/portfolio';
import { ProceduralMotionCanvas } from './ProceduralMotionCanvas';

gsap.registerPlugin(ScrollTrigger);

interface ShowreelSectionProps {
  profile: StudioProfile;
  onOpenManager: () => void;
}

export function ShowreelSection({ profile, onOpenManager }: ShowreelSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(true);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        stage,
        { scale: 0.88, opacity: 0.82 },
        {
          scale: 1,
          opacity: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top 80%',
            end: 'center center',
            scrub: 0.6,
            onUpdate: (self) => {
              setScrollProgress(self.progress);
            },
          },
        },
      );
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const togglePlay = () => {
    const next = !playing;
    setPlaying(next);
    if (videoRef.current) {
      if (next) videoRef.current.play().catch(() => {});
      else videoRef.current.pause();
    }
  };

  const toggleAudio = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    if (videoRef.current) {
      videoRef.current.muted = nextMuted;
      if (!nextMuted && videoRef.current.paused) {
        videoRef.current.play().catch(() => {});
        setPlaying(true);
      }
    }
  };

  return (
    <section
      id="showreel"
      ref={sectionRef}
      className="relative overflow-hidden border-t border-[#103B70]/60 bg-[#061426] py-24 lg:py-32"
    >
      <div className="relative z-10 mx-auto max-w-7xl px-6 lg:px-10">
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-semibold tracking-[0.22em] uppercase text-[#35B9FF] transition-colors hover:text-[#F5FAFF]">
              04. Cinematic Showreel
            </p>
            <h2
              className="mt-3 font-display text-3xl font-extrabold tracking-tight text-[#F5FAFF] transition-colors hover:text-[#35B9FF] sm:text-4xl lg:text-5xl"
              style={{ textWrap: 'balance' }}
            >
              {profile.showreelTitle}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <span className="font-mono text-xs tabular-nums text-[#A5DFFF]/80">
              REEL EXPANSION · {Math.round(scrollProgress * 100)}%
            </span>
            <button
              type="button"
              onClick={onOpenManager}
              className="group inline-flex items-center gap-1.5 rounded-lg border border-[#35B9FF]/45 bg-[#103B70]/45 px-3.5 py-2 text-xs font-semibold text-[#F5FAFF] transition-all duration-200 hover:border-[#35B9FF] hover:bg-[#087BCB] hover:text-[#F5FAFF] hover:shadow-[0_0_18px_rgba(53,185,255,0.35)] whitespace-nowrap shrink-0"
            >
              <Upload className="h-3.5 w-3.5 text-[#35B9FF] transition-colors group-hover:text-[#F5FAFF]" />
              <span>Set Showreel</span>
            </button>
          </div>
        </div>

        {/* Scroll-expanding Showreel Container */}
        <div
          ref={stageRef}
          className="relative mt-10 overflow-hidden rounded-2xl border border-[#35B9FF]/30 bg-[#061426] shadow-2xl"
        >
          <div className="relative aspect-video w-full overflow-hidden">
            {profile.showreelVideoUrl ? (
              <video
                ref={videoRef}
                src={profile.showreelVideoUrl}
                poster={profile.showreelPosterUrl}
                autoPlay
                muted={muted}
                loop
                playsInline
                className="h-full w-full object-cover"
              />
            ) : (
              <ProceduralMotionCanvas
                imageSrc={profile.showreelPosterUrl}
                title="24 Creative Space Showreel"
                playing={playing}
                className="h-full w-full object-cover"
              />
            )}

            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(6,20,38,0.18) 0%, rgba(6,20,38,0) 40%, rgba(6,20,38,0.85) 100%)',
              }}
            />

            {/* Bottom Controls Overlay */}
            <div className="absolute bottom-0 left-0 right-0 flex flex-wrap items-center justify-between gap-4 p-5 sm:p-7">
              <div>
                <p className="font-mono text-xs uppercase tracking-widest text-[#35B9FF] transition-colors hover:text-[#F5FAFF]">
                  24 CREATIVE SPACE · MASTER REEL
                </p>
                <p className="mt-1 text-sm text-[#A5DFFF]/85 transition-colors hover:text-[#35B9FF]">
                  {profile.showreelVideoUrl
                    ? 'Playing studio showreel cut. Toggle sound below.'
                    : 'Ambient motion preview active. Upload your master showreel MP4 in Studio Manager.'}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={playing ? 'Pause showreel' : 'Play showreel'}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#087BCB] px-4 py-2.5 text-xs font-semibold text-[#F5FAFF] transition-all duration-200 hover:bg-[#35B9FF] hover:text-[#061426] hover:shadow-[0_0_20px_rgba(53,185,255,0.4)] whitespace-nowrap shrink-0"
                >
                  {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 fill-current" />}
                  <span>{playing ? 'Pause' : 'Play'}</span>
                </button>

                <button
                  type="button"
                  onClick={toggleAudio}
                  aria-label={muted ? 'Enable sound' : 'Mute sound'}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#35B9FF]/45 bg-[#061426]/85 px-4 py-2.5 text-xs font-semibold text-[#F5FAFF] transition-all duration-200 hover:border-[#35B9FF] hover:bg-[#087BCB] hover:text-[#F5FAFF] whitespace-nowrap shrink-0"
                >
                  {muted ? <VolumeX className="h-4 w-4 text-[#A5DFFF]" /> : <Volume2 className="h-4 w-4 text-[#35B9FF]" />}
                  <span>{muted ? 'Unmute' : 'Sound On'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Scroll-linked progress bar */}
          <div className="h-[3px] w-full bg-[#103B70]">
            <div
              className="h-full bg-[#35B9FF] transition-[width] duration-75"
              style={{ width: `${Math.max(6, scrollProgress * 100)}%` }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
