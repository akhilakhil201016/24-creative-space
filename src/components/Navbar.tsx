import { useEffect, useState } from 'react';
import { motion } from 'motion/react';

export interface NavItem {
  id: string;
  label: string;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'works', label: 'Works' },
  { id: 'contact', label: 'Contact' },
];

interface NavbarProps {
  activeSection: string;
  onNavigate: (sectionId: string) => void;
}

export function Navbar({ activeSection, onNavigate }: NavbarProps) {
  const [pastHeroHeader, setPastHeroHeader] = useState(false);

  useEffect(() => {
    const syncTopOffset = () => {
      const aboutEl = document.getElementById('about');
      if (!aboutEl) {
        setPastHeroHeader(window.scrollY > 36);
        return;
      }
      const aboutTop = aboutEl.getBoundingClientRect().top;
      setPastHeroHeader(aboutTop <= window.innerHeight * 0.92);
    };

    syncTopOffset();
    window.addEventListener('scroll', syncTopOffset, { passive: true });
    window.addEventListener('resize', syncTopOffset, { passive: true });
    return () => {
      window.removeEventListener('scroll', syncTopOffset);
      window.removeEventListener('resize', syncTopOffset);
    };
  }, []);

  const handleLinkClick = (id: string) => {
    onNavigate(id);
  };

  return (
    <nav
      aria-label="Primary navigation"
      data-testid="floating-nav-pill"
      className={`fixed left-1/2 z-50 flex -translate-x-1/2 items-center gap-4 rounded-full border border-white/20 bg-white/[0.04] px-5 py-2 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_10px_30px_rgba(0,0,0,0.22)] transition-[top] duration-300 md:gap-6 md:px-6 ${
        pastHeroHeader ? 'top-3.5' : 'top-[62px] md:top-3.5'
      }`}
    >
      {NAV_ITEMS.map((item) => {
        const isActive = activeSection === item.id;
        return (
          <a
            key={item.id}
            href={`#${item.id}`}
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick(item.id);
            }}
            className={`relative py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#35B9FF] ${
              isActive ? 'text-[#F5FAFF]' : 'text-[#A5DFFF]/85'
            }`}
          >
            {item.label}
            {isActive && (
              <motion.span
                layoutId="nav-active-underline"
                className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#35B9FF]"
                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              />
            )}
          </a>
        );
      })}
    </nav>
  );
}
