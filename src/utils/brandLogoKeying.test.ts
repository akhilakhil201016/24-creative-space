import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BRAND_LOGO_SRC,
  HOVER_BRAND_LOGO_SRC,
  keyOutWhiteBackground,
} from './brandLogoKeying';

function makeSolidRgba(
  w: number,
  h: number,
  fill: [number, number, number, number],
): Uint8ClampedArray {
  const buf = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    buf[i * 4] = fill[0];
    buf[i * 4 + 1] = fill[1];
    buf[i * 4 + 2] = fill[2];
    buf[i * 4 + 3] = fill[3];
  }
  return buf;
}

test('BRAND_LOGO_SRC and HOVER_BRAND_LOGO_SRC point directly to the provided local logo assets', () => {
  assert.equal(BRAND_LOGO_SRC, '/assets/aistudio/image_34176dfb.png');
  assert.equal(HOVER_BRAND_LOGO_SRC, '/assets/aistudio/image_2a03dc79.png');
});

test('keyOutWhiteBackground removes outer white border while preserving blue/red mark and enclosed white highlight', () => {
  const w = 7;
  const h = 7;
  const img = makeSolidRgba(w, h, [255, 255, 255, 255]);

  // Draw a closed 5x5 royal-blue ring around (1..5, 1..5)
  for (let y = 1; y <= 5; y++) {
    for (let x = 1; x <= 5; x++) {
      const onRing = x === 1 || x === 5 || y === 1 || y === 5;
      if (onRing) {
        const p = (y * w + x) * 4;
        img[p] = 26;
        img[p + 1] = 35;
        img[p + 2] = 182;
        img[p + 3] = 255;
      }
    }
  }

  // Red center pixel at (3,3) and enclosed interior white highlight at (2,2)
  const redP = (3 * w + 3) * 4;
  img[redP] = 240;
  img[redP + 1] = 32;
  img[redP + 2] = 33;
  img[redP + 3] = 255;

  const out = keyOutWhiteBackground(img, w, h);

  // Outer corner (0,0) must be transparent
  assert.equal(out[3], 0);
  // Blue ring pixel (1,1) stays opaque
  assert.equal(out[(1 * w + 1) * 4 + 3], 255);
  // Red center pixel (3,3) stays opaque
  assert.equal(out[redP + 3], 255);
  // Enclosed white highlight inside the ring (2,2) is NOT flooded from outer edges
  assert.equal(out[(2 * w + 2) * 4 + 3], 255);
});
