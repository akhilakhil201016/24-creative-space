import { useEffect, useRef, useState } from 'react';
import { X, Play, Pause, Volume2, VolumeX, Maximize2, Upload } from 'lucide-react';
import type { VideoProject } from '../types/portfolio';
import { ProceduralMotionCanvas } from './ProceduralMotionCanvas';

interface VideoPlayerModalProps {
  video: VideoProject | null;
  onClose: () => void;
  onOpenManager: () => void;
}

export function VideoPlayerModal({
  video,
  onClose,
  onOpenManager,
}: VideoPlayerModalProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(true);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!video) return;
    setPlaying(true);
    setMuted(true);
    setProgress(0);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === ' ') {
        e.preventDefault();
        setPlaying((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [video, onClose]);

  useEffect(() => {
    if (!video) return;
    if (video.videoUrl && videoRef.current) {
      if (playing) {
        videoRef.current.play().catch(() => {});
      } else {
        videoRef.current.pause();
      }
      return;
    }
    if (!playing) return;
    const interval = window.setInterval(() => {
      setProgress((prev) => (prev >= 1 ? 0 : +(prev + 0.006).toFixed(4)));
    }, 60);
    return () => window.clearInterval(interval);
  }, [playing, video]);

  if (!video) return null;

  const togglePlay = () => {
    setPlaying((prev) => !prev);
  };

  const toggleMute = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    if (videoRef.current) {
      videoRef.current.muted = nextMuted;
    }
  };

  const handleScrub = (val: number) => {
    setProgress(val);
    if (videoRef.current && videoRef.current.duration) {
      videoRef.current.currentTime = val * videoRef.current.duration;
    }
  };

  const handleFullscreen = () => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Video player: ${video.title}`}
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[#061426]/95 p-4 sm:p-8"
      onClick={onClose}
    >
      <div
        ref={containerRef}
        onClick={(e) => e.stopPropagation()}
        className="relative flex w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#35B9FF]/30 bg-[#061426] shadow-2xl"
      >
        {/* Top bar */}
        <div className="flex items-center justify-between border-b border-[#103B70] px-5 py-3.5">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-[#35B9FF]">
              <span>{video.category}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-[#A5DFFF]">{video.year}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-[#A5DFFF]">{video.duration}</span>
            </div>
            <h3 className="mt-0.5 font-display text-lg font-bold text-[#F5FAFF]">
              {video.title}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close video player"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#103B70] bg-[#103B70]/35 text-[#F5FAFF] transition-colors hover:border-[#35B9FF] hover:bg-[#087BCB]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Stage */}
        <div className="relative aspect-video w-full bg-black">
          {video.videoUrl ? (
            <video
              ref={videoRef}
              src={video.videoUrl}
              poster={video.thumbnailUrl}
              autoPlay
              muted={muted}
              playsInline
              onTimeUpdate={() => {
                if (videoRef.current && videoRef.current.duration) {
                  setProgress(videoRef.current.currentTime / videoRef.current.duration);
                }
              }}
              className="h-full w-full object-contain"
            />
          ) : (
            <ProceduralMotionCanvas
              imageSrc={video.thumbnailUrl}
              title={video.title}
              playing={playing}
              progress={progress}
              className="h-full w-full object-cover"
            />
          )}

          {video.isTemplateSlot && !video.videoUrl && (
            <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#35B9FF]/30 bg-[#061426]/88 px-4 py-2.5">
              <p className="text-xs text-[#A5DFFF]">
                Studio motion preview active. Upload your MP4/WebM cut to replace this slot.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenManager();
                }}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#087BCB] px-3 py-1.5 text-xs font-semibold text-[#F5FAFF] hover:bg-[#35B9FF] hover:text-[#061426]"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Upload Video</span>
              </button>
            </div>
          )}
        </div>

        {/* Playback Controls */}
        <div className="flex flex-col gap-3 border-t border-[#103B70] bg-[#061426] px-5 py-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={togglePlay}
              aria-label={playing ? 'Pause video' : 'Play video'}
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#087BCB] text-[#F5FAFF] transition-colors hover:bg-[#35B9FF] hover:text-[#061426]"
            >
              {playing ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
            </button>

            <input
              type="range"
              aria-label="Seek video timeline"
              min={0}
              max={1}
              step={0.005}
              value={progress}
              onChange={(e) => handleScrub(parseFloat(e.target.value))}
              className="h-1.5 flex-1 cursor-pointer accent-[#35B9FF]"
            />

            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#103B70] bg-[#103B70]/30 text-[#A5DFFF] hover:border-[#35B9FF] hover:text-[#F5FAFF]"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={handleFullscreen}
              aria-label="Toggle fullscreen"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#103B70] bg-[#103B70]/30 text-[#A5DFFF] hover:border-[#35B9FF] hover:text-[#F5FAFF]"
            >
              <Maximize2 className="h-4 w-4" />
            </button>
          </div>

          <p className="text-sm text-[#A5DFFF]/80">{video.description}</p>
        </div>
      </div>
    </div>
  );
}
