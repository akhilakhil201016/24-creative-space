import type { DesignProject, VideoProject } from '../types/portfolio';
import { DesignPortfolioSection } from './DesignPortfolioSection';

interface WorksSectionProps {
  designs?: DesignProject[];
  videos?: VideoProject[];
  paused?: boolean;
  onSelectDesign: (design: DesignProject) => void;
  onOpenManager?: (tab: 'designs') => void;
}

export function WorksSection({
  designs,
  videos,
  paused = false,
  onSelectDesign,
  onOpenManager,
}: WorksSectionProps) {
  return (
    <section
      id="works"
      aria-label="Selected Works"
      className="relative overflow-x-clip border-t border-[#103B70]/60 bg-[#061426]"
    >
      <DesignPortfolioSection
        designs={designs}
        videos={videos}
        paused={paused}
        onSelectDesign={onSelectDesign}
        onOpenManager={onOpenManager ? () => onOpenManager('designs') : undefined}
      />
    </section>
  );
}
