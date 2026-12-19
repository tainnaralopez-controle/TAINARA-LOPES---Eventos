import {
  BedDouble,
  Coffee,
  DoorOpen,
  Handshake,
  LayoutGrid,
  Monitor,
} from 'lucide-react';
import {
  STRUCTURE_SERVICES,
  type StructureServiceItem,
} from '../data/eventSpaces';
import { Reveal } from './Reveal';

function ServiceIcon({ icon }: { icon: StructureServiceItem['icon'] }) {
  const props = {
    className: 'w-6 h-6 text-[#D68C54]',
    strokeWidth: 1.5,
    'aria-hidden': true as const,
  };
  switch (icon) {
    case 'layout':
      return <LayoutGrid {...props} />;
    case 'door':
      return <DoorOpen {...props} />;
    case 'monitor':
      return <Monitor {...props} />;
    case 'coffee':
      return <Coffee {...props} />;
    case 'bed':
      return <BedDouble {...props} />;
    case 'handshake':
      return <Handshake {...props} />;
  }
}

export function StructureServicesSection() {
  return (
    <section
      id="estrutura"
      className="scroll-mt-16 relative overflow-hidden bg-[#0E1319] text-[#F4F6F9] py-20 lg:py-28 border-b border-white/8"
    >
      {/* Subtle diagonal copper hairline accents matching editorial reference */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-24 left-[14%] h-[140%] w-px rotate-[18deg] bg-gradient-to-b from-[#C87A43]/25 via-[#C87A43]/8 to-transparent" />
        <div className="absolute -top-24 left-[52%] h-[140%] w-px rotate-[18deg] bg-gradient-to-b from-[#C87A43]/20 via-[#C87A43]/6 to-transparent" />
        <div className="absolute -top-24 right-[10%] h-[140%] w-px rotate-[18deg] bg-gradient-to-b from-[#C87A43]/15 via-transparent to-transparent" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[780px] h-[340px] rounded-full bg-[#C87A43]/[0.05] blur-3xl" />
      </div>

      <div className="relative max-w-[1200px] mx-auto px-6">
        <Reveal>
          <div className="text-center max-w-3xl mx-auto">
            <p className="font-sans text-xs font-medium tracking-[0.06em] text-[#E0965E]">
              Estrutura e serviços
            </p>
            <h2 className="mt-4 font-display text-3xl sm:text-4xl lg:text-[3rem] font-semibold leading-[1.12] tracking-[-0.025em] text-white">
              Uma estrutura preparada para receber seu evento.
            </h2>
            <p className="mt-5 font-sans text-base sm:text-lg text-[#B4BFC9] leading-[1.6] max-w-[58ch] mx-auto">
              Conheça os diferenciais oferecidos pelo Blue Tree Towers Caxias do Sul e o que compõe cada etapa da contratação.
            </p>
          </div>
        </Reveal>

        <Reveal delayMs={80}>
          <div className="mt-14 rounded-2xl border border-white/10 bg-[#121820]/90 overflow-hidden shadow-[0_24px_60px_-24px_rgba(0,0,0,0.65)]">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 bg-white/8 gap-px">
              {STRUCTURE_SERVICES.map((item) => (
                <article
                  key={item.id}
                  className="bg-[#121820] p-8 sm:p-9 lg:p-10 flex flex-col justify-between gap-6 transition-colors duration-200 hover:bg-[#161E29]"
                >
                  <div>
                    <ServiceIcon icon={item.icon} />
                    <h3 className="mt-5 font-display text-lg font-semibold tracking-[-0.01em] text-white">
                      {item.title}
                    </h3>
                    <p className="mt-2.5 font-sans text-sm text-[#AAB6C2] leading-[1.65]">
                      {item.description}
                    </p>
                  </div>

                  <p className="pt-4 border-t border-white/8 font-sans text-xs font-medium text-[#E0965E]/90">
                    {item.scopeLabel}
                  </p>
                </article>
              ))}
            </div>
          </div>

          <p className="mt-6 text-center font-sans text-xs text-[#909EAB] leading-relaxed">
            Itens de alimentação, hospedagem e equipamentos específicos são detalhados de forma transparente na proposta comercial conforme a necessidade de cada evento.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
