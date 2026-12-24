import { useEffect, useRef } from 'react';

interface ProceduralMotionCanvasProps {
  imageSrc: string;
  title: string;
  playing: boolean;
  progress?: number; // 0 to 1 optional external scrub
  className?: string;
}

export function ProceduralMotionCanvas({
  imageSrc,
  title,
  playing,
  progress,
  className = '',
}: ProceduralMotionCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const progressRef = useRef(progress ?? 0);
  const playingRef = useRef(playing);

  useEffect(() => {
    playingRef.current = playing;
  }, [playing]);

  useEffect(() => {
    if (typeof progress === 'number') {
      progressRef.current = progress;
    }
  }, [progress]);

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = imageSrc;
    img.onload = () => {
      imgRef.current = img;
    };
  }, [imageSrc]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let time = progressRef.current * 12;

    const drawFrame = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Base midnight navy canvas
      ctx.fillStyle = '#061426';
      ctx.fillRect(0, 0, w, h);

      const t = typeof progress === 'number' && !playingRef.current ? progress * 12 : time;
      const img = imgRef.current;

      if (img && img.naturalWidth > 0) {
        const scale = 1.06 + Math.sin(t * 0.45) * 0.04;
        const panX = Math.sin(t * 0.35) * 14;
        const panY = Math.cos(t * 0.28) * 10;

        const imgAspect = img.naturalWidth / img.naturalHeight;
        const canvasAspect = w / h;
        let drawW = w * scale;
        let drawH = h * scale;
        if (imgAspect > canvasAspect) {
          drawW = drawH * imgAspect;
        } else {
          drawH = drawW / imgAspect;
        }

        const dx = (w - drawW) / 2 + panX;
        const dy = (h - drawH) / 2 + panY;
        ctx.drawImage(img, dx, dy, drawW, drawH);
      }

      // Anamorphic electric-blue light sweep
      const sweepX = ((Math.sin(t * 0.65) + 1) / 2) * w;
      const grad = ctx.createRadialGradient(sweepX, h * 0.48, 12, sweepX, h * 0.48, w * 0.55);
      grad.addColorStop(0, 'rgba(53, 185, 255, 0.24)');
      grad.addColorStop(0.5, 'rgba(8, 123, 203, 0.08)');
      grad.addColorStop(1, 'rgba(6, 20, 38, 0.45)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Horizontal anamorphic flare streak
      const flareY = h * (0.45 + Math.sin(t * 0.4) * 0.05);
      const flareGrad = ctx.createLinearGradient(0, flareY, w, flareY);
      flareGrad.addColorStop(0, 'rgba(53, 185, 255, 0)');
      flareGrad.addColorStop(0.5, 'rgba(165, 223, 255, 0.35)');
      flareGrad.addColorStop(1, 'rgba(53, 185, 255, 0)');
      ctx.fillStyle = flareGrad;
      ctx.fillRect(0, flareY - 1.5, w, 3);

      // Letterbox cinema bars
      const barH = Math.round(h * 0.06);
      ctx.fillStyle = 'rgba(6, 20, 38, 0.9)';
      ctx.fillRect(0, 0, w, barH);
      ctx.fillRect(0, h - barH, w, barH);

      if (playingRef.current) {
        time += 0.018;
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    drawFrame();

    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [playing, progress, title]);

  return (
    <canvas
      ref={canvasRef}
      width={640}
      height={360}
      aria-label={`Motion preview for ${title}`}
      className={className}
    />
  );
}
