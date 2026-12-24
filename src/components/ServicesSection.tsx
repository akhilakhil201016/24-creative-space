import { useState } from 'react';
import { motion } from 'motion/react';
import { Film, Layers, Sparkles, ArrowUpRight, Check } from 'lucide-react';
import type { ServiceItem } from '../types/portfolio';

interface ServicesSectionProps {
  services: ServiceItem[];
  onContactWithCategory: (category: string) => void;
}

function ServiceTiltCard({
  service,
  onSelect,
}: {
  service: ServiceItem;
  onSelect: () => void;
}) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -y * 6, ry: x * 6 });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0 });

  const IconComponent =
    service.iconType === 'film'
      ? Film
      : service.iconType === 'layers'
        ? Layers
        : Sparkles;

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      onMouseMove={handleMouseMove}
      onMouseLeave={resetTilt}
      style={{
        transform: `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        transition: 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1)',
      }}
      className="group relative flex flex-col justify-between rounded-2xl border border-[#103B70]/90 bg-[#103B70]/20 p-7 transition-colors duration-300 hover:border-[#35B9FF]/80"
    >
      <div>
        <div className="flex items-center justify-between">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#35B9FF]/35 bg-[#061426] text-[#35B9FF] transition-transform duration-300 group-hover:scale-110">
            <IconComponent className="h-6 w-6" />
          </div>
          <span className="font-mono text-xs font-medium tracking-widest text-[#A5DFFF]/70 tabular-nums">
            SERVICE {service.index}
          </span>
        </div>

        <h3 className="mt-6 font-display text-2xl font-extrabold tracking-tight text-[#F5FAFF]">
          {service.title}
        </h3>
        <p className="mt-1 text-xs font-medium tracking-wider uppercase text-[#35B9FF]">
          {service.subtitle}
        </p>

        <p className="mt-4 text-sm leading-relaxed text-[#A5DFFF]/85">
          {service.description}
        </p>

        <ul className="mt-6 space-y-2.5 border-t border-[#103B70]/80 pt-5">
          {service.deliverables.map((item) => (
            <li
              key={item}
              className="flex items-center gap-2.5 text-sm text-[#F5FAFF]/90"
            >
              <Check className="h-4 w-4 shrink-0 text-[#35B9FF]" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>

      <button
        type="button"
        onClick={onSelect}
        className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#087BCB] px-5 py-3 text-xs font-semibold tracking-wider uppercase text-[#F5FAFF] transition-colors hover:bg-[#35B9FF] hover:text-[#061426] focus-visible:outline-2 focus-visible:outline-[#35B9FF]"
      >
        <span>Contact Me</span>
        <ArrowUpRight className="h-4 w-4" />
      </button>
    </motion.div>
  );
}

export function ServicesSection({
  services,
  onContactWithCategory,
}: ServicesSectionProps) {
  return (
    <section
      id="services"
      className="relative overflow-hidden border-t border-[#103B70]/60 bg-[#061426] py-24 lg:py-32"
    >
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-[0.22em] uppercase text-[#35B9FF]">
            05. Creative Services
          </p>
          <h2
            className="mt-3 font-display text-3xl font-extrabold tracking-tight text-[#F5FAFF] sm:text-4xl lg:text-5xl"
            style={{ textWrap: 'balance' }}
          >
            LET&apos;S TURN YOUR IDEAS INTO VISUALS.
          </h2>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {services.map((service) => (
            <ServiceTiltCard
              key={service.id}
              service={service}
              onSelect={() => onContactWithCategory(service.title)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
