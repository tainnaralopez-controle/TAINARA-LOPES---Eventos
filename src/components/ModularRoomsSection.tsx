import { useState } from 'react';
import { Check, MessageCircle } from 'lucide-react';
import { getModularSpaceById, MODULAR_SPACES } from '../data/eventSpaces';
import { buildWhatsAppUrl } from '../utils/whatsapp';
import { ResilientImage } from './ResilientImage';
import { Reveal } from './Reveal';

interface ModularRoomsSectionProps {
  whatsappPhone?: string;
}

export function ModularRoomsSection({
  whatsappPhone,
}: ModularRoomsSectionProps) {
  const [selectedId, setSelectedId] = useState<string>(MODULAR_SPACES[0].id);
  const activeSpace = getModularSpaceById(selectedId);
  const whatsappUrl = buildWhatsAppUrl(
    `Olá, Tainara! Gostaria de ajuda para escolher a melhor configuração de sala para o meu evento (${activeSpace.label}) no Blue Tree Towers Caxias do Sul.`,
    whatsappPhone,
  );

  return (
    <section
      id="salas"
      className="scroll-mt-16 bg-[#0E151E] text-[#F4F6F9] py-16 lg:py-22 border-b border-white/8"
    >
      <div className="max-w-[1200px] mx-auto px-6">
        <Reveal>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="max-w-2xl">
              <p className="font-sans text-xs font-medium tracking-[0.06em] text-[#E0965E]">
                Salas moduláveis
              </p>
              <h2 className="mt-4 font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold leading-[1.12] tracking-[-0.025em] text-white">
                Espaços flexíveis para diferentes configurações.
              </h2>
              <p className="mt-4 font-sans text-base text-[#B4BFC9] leading-[1.6]">
                Determinadas salas podem ser integradas ou reorganizadas conforme o perfil do encontro. Você não precisa definir sozinho — ajudamos a indicar a melhor opção para o seu grupo.
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Ambientes e configurações"
              className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#090D12] border border-white/10 self-start lg:self-auto"
            >
              {MODULAR_SPACES.map((space) => {
                const active = space.id === activeSpace.id;
                return (
                  <button
                    key={space.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedId(space.id)}
                    className={`px-4 py-2 rounded-lg font-sans text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E0965E] ${
                      active
                        ? 'bg-[#C87A43] text-white'
                        : 'text-[#A5B1BD] hover:text-white'
                    }`}
                  >
                    {space.label}
                  </button>
                );
              })}
            </div>
          </div>
        </Reveal>

        <Reveal delayMs={80}>
          <div
            key={activeSpace.id}
            className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-9 items-stretch"
          >
            <div className="lg:col-span-7 rounded-2xl overflow-hidden border border-white/10 bg-[#090D12] aspect-[4/3] lg:aspect-auto lg:min-h-[380px] lg:max-h-[470px]">
              <ResilientImage
                src={activeSpace.imageUrl}
                alt={activeSpace.imageAlt}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#121923] p-7 sm:p-8 flex flex-col justify-between gap-6">
              <div>
                <p className="font-sans text-xs font-medium text-[#E0965E]">
                  {activeSpace.label}
                </p>
                <h3 className="mt-2.5 font-display text-2xl font-semibold leading-[1.2] tracking-[-0.02em] text-white">
                  {activeSpace.title}
                </h3>
                <p className="mt-3 font-sans text-sm sm:text-[0.95rem] text-[#B4BFC9] leading-[1.6]">
                  {activeSpace.description}
                </p>

                <ul className="mt-5 pt-5 border-t border-white/10 space-y-2.5">
                  {activeSpace.highlights.map((highlight) => (
                    <li
                      key={highlight}
                      className="flex items-start gap-3 font-sans text-sm text-[#D7E0E8]"
                    >
                      <Check
                        className="w-4 h-4 text-[#E0965E] shrink-0 mt-1"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                      <span>{highlight}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-3">
                <p className="font-sans text-xs text-[#9BA7B4]">
                  Configurações e disponibilidade são confirmadas na proposta conforme a data e o número de participantes.
                </p>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-[#C87A43]/60 text-white font-sans text-sm font-medium hover:bg-[#C87A43] hover:border-[#C87A43] transition-colors duration-150 whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4 text-[#E0965E] group-hover:text-white transition-colors" aria-hidden="true" />
                  Consultar configuração ideal
                </a>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
