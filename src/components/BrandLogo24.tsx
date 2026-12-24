import { useEffect, useState } from 'react';
import {
  BRAND_LOGO_SRC,
  getCachedTransparentBrandLogoDataUrl,
  loadTransparentBrandLogoCanvas,
} from '../utils/brandLogoKeying';

interface BrandLogo24Props {
  alt?: string;
  className?: string;
  glow?: boolean;
  testId?: string;
}

export function BrandLogo24({
  alt = '24 Creative Space logo',
  className = 'h-9 w-auto',
  glow = true,
  testId,
}: BrandLogo24Props) {
  const [src, setSrc] = useState<string>(
    () => getCachedTransparentBrandLogoDataUrl() ?? BRAND_LOGO_SRC,
  );

  useEffect(() => {
    const cached = getCachedTransparentBrandLogoDataUrl();
    if (cached) {
      setSrc(cached);
      return;
    }
    let mounted = true;
    loadTransparentBrandLogoCanvas()
      .then(() => {
        const url = getCachedTransparentBrandLogoDataUrl();
        if (mounted && url) {
          setSrc(url);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <img
      src={src}
      alt={alt}
      aria-hidden={alt === '' ? true : undefined}
      data-testid={testId}
      data-reveal-brand-logo="true"
      draggable={false}
      className={`select-none object-contain ${className}`.trim()}
      style={
        glow
          ? {
              filter:
                'drop-shadow(0 0 1px rgba(255, 255, 255, 0.72)) drop-shadow(0 0 10px rgba(165, 223, 255, 0.42))',
            }
          : undefined
      }
    />
  );
}
