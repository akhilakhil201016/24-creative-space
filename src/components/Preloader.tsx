import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { BrandLogo24 } from './BrandLogo24';

interface PreloaderProps {
  onComplete: () => void;
}

export function Preloader({ onComplete }: PreloaderProps) {
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' || params.get('laptopScreen') === '1') return false;
    if (window.self !== window.top) return false;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    return true;
  });

  useEffect(() => {
    if (!visible) {
      onComplete();
      return;
    }
    const timer = window.setTimeout(() => {
      setVisible(false);
      onComplete();
    }, 1150);
    return () => window.clearTimeout(timer);
  }, [visible, onComplete]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] } }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#061426]"
          aria-hidden="true"
        >
          <div className="relative flex flex-col items-center">
            <motion.div
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="relative flex items-center justify-center w-32 h-28 rounded-2xl border border-[#35B9FF]/35 bg-[#103B70]/25 px-4"
            >
              <BrandLogo24 alt="" className="h-16 w-auto" testId="preloader-brand-logo" />
              <motion.span
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.7, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="absolute bottom-2.5 left-5 right-5 h-[2px] origin-left bg-[#35B9FF]"
              />
            </motion.div>
            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.25 }}
              className="mt-5 font-display text-xs font-semibold tracking-[0.28em] text-[#A5DFFF]"
            >
              24 CREATIVE SPACE
            </motion.p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
