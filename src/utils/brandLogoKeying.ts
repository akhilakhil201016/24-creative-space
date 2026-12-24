export const BRAND_LOGO_SRC = '/assets/aistudio/image_34176dfb.png';
export const HOVER_BRAND_LOGO_SRC = '/assets/aistudio/image_2a03dc79.png';
export const BRAND_LOGO_ASPECT_RATIO = 687 / 546;

/**
 * Removes contiguous outer white background pixels from an RGBA image buffer using
 * a 4-edge flood-fill and applies a 1-pixel anti-alias edge de-fringe pass so
 * interior highlights (such as the specular rim on the red play triangle) stay intact.
 */
export function keyOutWhiteBackground(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(rgba);
  const total = width * height;
  if (total === 0) return out;

  const isBgCandidate = (idx: number): boolean => {
    const p = idx * 4;
    const r = out[p];
    const g = out[p + 1];
    const b = out[p + 2];
    const a = out[p + 3];
    if (a === 0) return true;
    const minC = Math.min(r, g, b);
    const maxC = Math.max(r, g, b);
    return minC >= 228 && maxC - minC <= 26;
  };

  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const pushIfBg = (idx: number) => {
    if (!visited[idx] && isBgCandidate(idx)) {
      visited[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < width; x++) {
    pushIfBg(x);
    pushIfBg((height - 1) * width + x);
  }
  for (let y = 0; y < height; y++) {
    pushIfBg(y * width);
    pushIfBg(y * width + (width - 1));
  }

  while (head < tail) {
    const cur = queue[head++];
    out[cur * 4 + 3] = 0;

    const cx = cur % width;
    const cy = (cur / width) | 0;

    if (cx > 0) pushIfBg(cur - 1);
    if (cx < width - 1) pushIfBg(cur + 1);
    if (cy > 0) pushIfBg(cur - width);
    if (cy < height - 1) pushIfBg(cur + width);
  }

  // Soft 1-pixel fringe cleanup on foreground pixels touching keyed background
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = y * width + x;
      if (visited[idx]) continue;

      const touchesBg =
        visited[idx - 1] ||
        visited[idx + 1] ||
        visited[idx - width] ||
        visited[idx + width];

      if (!touchesBg) continue;

      const p = idx * 4;
      const r = out[p];
      const g = out[p + 1];
      const b = out[p + 2];
      const minC = Math.min(r, g, b);
      const maxC = Math.max(r, g, b);

      // Neutral white/gray anti-aliased edge pixels: fade alpha smoothly and un-white color
      if (minC >= 165 && maxC - minC <= 38) {
        const t = Math.min(1, Math.max(0, (232 - minC) / 72));
        out[p + 3] = Math.round(out[p + 3] * t);
      }
    }
  }

  return out;
}

const cachedCanvasPromises = new Map<string, Promise<HTMLCanvasElement>>();
const cachedDataUrls = new Map<string, string>();

export function getCachedTransparentBrandLogoDataUrl(src = BRAND_LOGO_SRC): string | null {
  return cachedDataUrls.get(src) ?? null;
}

export function loadTransparentBrandLogoCanvas(src = BRAND_LOGO_SRC): Promise<HTMLCanvasElement> {
  const existing = cachedCanvasPromises.get(src);
  if (existing) return existing;

  const promise = new Promise<HTMLCanvasElement>((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      try {
        const w = img.naturalWidth || 687;
        const h = img.naturalHeight || 546;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Could not create 2D context for logo keying'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        const keyed = keyOutWhiteBackground(imageData.data, w, h);
        ctx.putImageData(new ImageData(new Uint8ClampedArray(keyed), w, h), 0, 0);
        try {
          cachedDataUrls.set(src, canvas.toDataURL('image/png'));
        } catch {
          // Ignore tainted canvas errors if any
        }
        resolve(canvas);
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => {
      cachedCanvasPromises.delete(src);
      reject(new Error(`Failed to load brand logo asset: ${src}`));
    };
    img.src = src;
  });

  cachedCanvasPromises.set(src, promise);
  return promise;
}
