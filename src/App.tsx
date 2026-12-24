import { useCallback, useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { DEFAULT_PORTFOLIO_DATA } from './data/defaultPortfolio';
import type { DesignProject, PortfolioData } from './types/portfolio';
import type { SharedCursorState } from './utils/cursorRevealLogic';
import { getActiveNavSection } from './utils/portfolioLogic';
import { Preloader } from './components/Preloader';
import { CustomCursor } from './components/CustomCursor';
import { GlobalCursorReveal } from './components/GlobalCursorReveal';
import { Navbar, NAV_ITEMS } from './components/Navbar';
import { HeroSection, HomepageHeroContent } from './components/HeroSection';
import { AboutSection } from './components/AboutSection';
import { WorksSection } from './components/WorksSection';
import { ContactSection } from './components/ContactSection';
import { LightboxModal } from './components/LightboxModal';
import { StudioManagerModal } from './components/StudioManagerModal';

gsap.registerPlugin(ScrollTrigger);

const PORTFOLIO_CHANNEL = '24cs-portfolio-sync';

function detectEmbeddedLaptopScreen(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.get('laptopScreen') === '1';
}

export default function App() {
  const [isEmbeddedScreen] = useState(detectEmbeddedLaptopScreen);
  const [portfolio, setPortfolio] = useState<PortfolioData>(DEFAULT_PORTFOLIO_DATA);
  const [activeSection, setActiveSection] = useState('home');
  const [selectedDesign, setSelectedDesign] = useState<DesignProject | null>(null);
  const [managerOpen, setManagerOpen] = useState(false);
  const [managerTab, setManagerTab] = useState<'designs' | 'profile' | 'contact'>('designs');
  const [preloaderDone, setPreloaderDone] = useState(isEmbeddedScreen);

  const lenisRef = useRef<Lenis | null>(null);
  const sharedCursorRef = useRef<SharedCursorState>({
    x: -200,
    y: -200,
    visible: false,
  });
  const backgroundPaused = Boolean(selectedDesign) || managerOpen;
  const backgroundPausedRef = useRef(backgroundPaused);
  backgroundPausedRef.current = backgroundPaused;

  // Pause Lenis scroll lock, marquee CSS animations, and body scroll whenever a card/modal is open
  useEffect(() => {
    if (isEmbeddedScreen) return;
    if (backgroundPaused) {
      lenisRef.current?.stop();
      document.documentElement.dataset.backgroundPaused = 'true';
      document.documentElement.style.overflow = 'hidden';
      document.body.style.overflow = 'hidden';
    } else {
      lenisRef.current?.start();
      delete document.documentElement.dataset.backgroundPaused;
      document.documentElement.style.overflow = '';
      document.body.style.overflow = '';
    }
    return () => {
      delete document.documentElement.dataset.backgroundPaused;
      document.documentElement.style.overflow = '';
      document.body.style.overflow = '';
    };
  }, [isEmbeddedScreen, backgroundPaused]);

  // Load persisted portfolio data & subscribe to live updates across parent <-> laptop iframe
  useEffect(() => {
    fetch('/api/portfolio')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: PortfolioData | null) => {
        if (data && Array.isArray(data.designs)) {
          setPortfolio(data);
          window.requestAnimationFrame(() => {
            ScrollTrigger.sort();
            ScrollTrigger.refresh();
          });
        }
      })
      .catch(() => {
        // Fallback smoothly to default seed data if offline
      });

    if (typeof BroadcastChannel === 'undefined') return;
    const channel = new BroadcastChannel(PORTFOLIO_CHANNEL);
    const onMessage = (event: MessageEvent<{ type?: string; data?: PortfolioData }>) => {
      if (event.data?.type === '24cs-portfolio-updated' && event.data.data) {
        setPortfolio(event.data.data);
      }
    };
    channel.addEventListener('message', onMessage);
    return () => {
      channel.removeEventListener('message', onMessage);
      channel.close();
    };
  }, []);

  const updateActiveSection = useCallback(() => {
    const offsets = NAV_ITEMS.map((item) => {
      const el = document.getElementById(item.id);
      const target = el?.parentElement?.classList.contains('pin-spacer')
        ? el.parentElement
        : el;
      const top = target ? target.getBoundingClientRect().top + window.scrollY : 0;
      return {
        id: item.id,
        top,
        height: target ? target.offsetHeight : 0,
      };
    });
    const probeOffset = Math.min(320, Math.round(window.innerHeight * 0.34));
    setActiveSection(getActiveNavSection(offsets, window.scrollY, probeOffset));
  }, []);

  // Initialize Lenis smooth scroll + GSAP ScrollTrigger sync (outer website only)
  useEffect(() => {
    if (isEmbeddedScreen) return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const lenis = new Lenis({
      duration: 1.15,
      smoothWheel: true,
    });
    lenisRef.current = lenis;
    if (backgroundPausedRef.current) {
      lenis.stop();
    }

    const onLenisScroll = () => {
      ScrollTrigger.update();
      updateActiveSection();
    };
    lenis.on('scroll', onLenisScroll);

    const update = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(update);
    gsap.ticker.lagSmoothing(0);

    return () => {
      lenis.off('scroll', onLenisScroll);
      gsap.ticker.remove(update);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [isEmbeddedScreen, updateActiveSection]);

  // Track active navigation section (outer website only)
  useEffect(() => {
    if (isEmbeddedScreen) return;

    updateActiveSection();
    window.addEventListener('scroll', updateActiveSection, { passive: true });
    ScrollTrigger.addEventListener('refresh', updateActiveSection);
    return () => {
      window.removeEventListener('scroll', updateActiveSection);
      ScrollTrigger.removeEventListener('refresh', updateActiveSection);
    };
  }, [isEmbeddedScreen, updateActiveSection]);

  const navigateToSection = useCallback(
    (sectionId: string) => {
      if (isEmbeddedScreen) {
        window.parent.postMessage(
          { type: '24cs-navigate', sectionId },
          window.location.origin,
        );
        return;
      }
      if (backgroundPausedRef.current) return;
      if (sectionId === 'home') {
        if (lenisRef.current) {
          if (Math.abs(lenisRef.current.actualScroll - window.scrollY) > 2) {
            lenisRef.current.scrollTo(window.scrollY, { immediate: true });
          }
          lenisRef.current.scrollTo(0);
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        return;
      }
      const target = document.getElementById(sectionId);
      if (!target) return;
      const docTop = target.getBoundingClientRect().top + window.scrollY;
      const targetY = Math.max(0, Math.round(docTop - 64));
      if (lenisRef.current) {
        if (Math.abs(lenisRef.current.actualScroll - window.scrollY) > 2) {
          lenisRef.current.scrollTo(window.scrollY, { immediate: true });
        }
        lenisRef.current.scrollTo(targetY);
      } else {
        window.scrollTo({ top: targetY, behavior: 'smooth' });
      }
    },
    [isEmbeddedScreen],
  );

  // Forward mousewheel & touch swipe events from fullscreen iframe to outer Lenis scroller
  useEffect(() => {
    if (!isEmbeddedScreen) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      window.parent.postMessage(
        { type: '24cs-wheel', deltaY: e.deltaY },
        window.location.origin,
      );
    };

    let lastTouchY: number | null = null;
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        lastTouchY = e.touches[0].clientY;
      }
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length !== 1 || lastTouchY === null) return;
      const currentTouchY = e.touches[0].clientY;
      const deltaY = lastTouchY - currentTouchY;
      lastTouchY = currentTouchY;
      if (Math.abs(deltaY) > 0.5) {
        e.preventDefault();
        window.parent.postMessage(
          { type: '24cs-touch-scroll', deltaY },
          window.location.origin,
        );
      }
    };
    const onTouchEnd = () => {
      lastTouchY = null;
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('touchcancel', onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [isEmbeddedScreen]);

  // Listen for navigation & wheel/touch events forwarded from the live homepage iframe inside the laptop screen
  useEffect(() => {
    if (isEmbeddedScreen) return;
    const onParentMessage = (
      event: MessageEvent<{ type?: string; sectionId?: string; deltaY?: number }>,
    ) => {
      if (event.origin !== window.location.origin) return;
      if (backgroundPausedRef.current) return;
      if (event.data?.type === '24cs-navigate' && typeof event.data.sectionId === 'string') {
        navigateToSection(event.data.sectionId);
      } else if (
        (event.data?.type === '24cs-wheel' || event.data?.type === '24cs-touch-scroll') &&
        typeof event.data.deltaY === 'number'
      ) {
        const isTouch = event.data.type === '24cs-touch-scroll';
        const currentY = lenisRef.current ? lenisRef.current.targetScroll : window.scrollY;
        const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        const targetY = Math.min(Math.max(0, currentY + event.data.deltaY), maxY);
        if (lenisRef.current) {
          if (isTouch) {
            lenisRef.current.scrollTo(targetY, { immediate: true });
          } else {
            lenisRef.current.scrollTo(targetY, { duration: 0.28 });
          }
        } else {
          window.scrollTo({ top: targetY, behavior: 'instant' as ScrollBehavior });
        }
      }
    };
    window.addEventListener('message', onParentMessage);
    return () => window.removeEventListener('message', onParentMessage);
  }, [isEmbeddedScreen, navigateToSection]);

  const openManager = useCallback(
    (tab: 'designs' | 'profile' | 'contact') => {
      setManagerTab(tab);
      setManagerOpen(true);
    },
    [],
  );

  const handleSavePortfolio = async (next: PortfolioData): Promise<boolean> => {
    try {
      const res = await fetch('/api/portfolio', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(next),
      });
      if (!res.ok) return false;
      setPortfolio(next);
      if (typeof BroadcastChannel !== 'undefined') {
        const channel = new BroadcastChannel(PORTFOLIO_CHANNEL);
        channel.postMessage({ type: '24cs-portfolio-updated', data: next });
        channel.close();
      }
      return true;
    } catch {
      return false;
    }
  };

  const handlePreloaderComplete = useCallback(() => {
    setPreloaderDone(true);
  }, []);

  const primaryBackdropUrl =
    portfolio.designs[0]?.imageUrl || portfolio.videos[0]?.thumbnailUrl;
  const secondaryBackdropUrl =
    portfolio.designs[1]?.imageUrl ||
    portfolio.designs[0]?.imageUrl ||
    portfolio.videos[1]?.thumbnailUrl;

  // When rendered inside the 3D laptop display iframe (/?laptopScreen=1),
  // render the actual live Homepage hero screen without duplicating the fixed top Navbar
  if (isEmbeddedScreen) {
    return (
      <div
        className="relative h-screen w-screen overflow-hidden bg-[#061426] text-[#F5FAFF]"
        data-testid="embedded-homepage-screen"
        data-app-ready="true"
      >
        <main className="h-full w-full">
          <HomepageHeroContent
            profile={portfolio.profile}
            backdropImageUrl={primaryBackdropUrl}
            secondaryBackdropUrl={secondaryBackdropUrl}
            onExploreWork={() => navigateToSection('works')}
            onHireStudio={() => navigateToSection('contact')}
          />
        </main>
        <GlobalCursorReveal embeddedMode />
      </div>
    );
  }

  return (
    <div
      className="min-h-screen bg-[#061426] text-[#F5FAFF]"
      data-app-ready={preloaderDone ? 'true' : 'false'}
      data-background-paused={backgroundPaused ? 'true' : 'false'}
    >
      <Preloader onComplete={handlePreloaderComplete} />
      <CustomCursor sharedCursorRef={sharedCursorRef} />

      <Navbar activeSection={activeSection} onNavigate={navigateToSection} />

      <main>
        <HeroSection
          profile={portfolio.profile}
          backdropImageUrl={primaryBackdropUrl}
          paused={backgroundPaused}
          sharedCursorRef={sharedCursorRef}
          onLogoClick={() => navigateToSection('home')}
          onExploreWork={() => navigateToSection('works')}
          onHireStudio={() => navigateToSection('contact')}
        />

        <AboutSection
          profile={portfolio.profile}
          paused={backgroundPaused}
          onEditProfile={() => openManager('profile')}
        />

        <WorksSection
          designs={portfolio.designs}
          videos={portfolio.videos}
          paused={backgroundPaused}
          onSelectDesign={setSelectedDesign}
          onOpenManager={openManager}
        />

        <ContactSection
          contact={portfolio.contact}
          preselectedCategory=""
        />
      </main>

      <LightboxModal
        design={selectedDesign}
        videos={portfolio.videos}
        onClose={() => setSelectedDesign(null)}
      />

      <StudioManagerModal
        open={managerOpen}
        data={portfolio}
        initialTab={managerTab}
        onClose={() => setManagerOpen(false)}
        onSavePortfolio={handleSavePortfolio}
      />
    </div>
  );
}
