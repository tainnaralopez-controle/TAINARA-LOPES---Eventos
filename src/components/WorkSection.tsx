import { ClipboardCheck, HeartHandshake, ShieldCheck } from 'lucide-react';
import { DEFAULT_WORK_PHOTO_URLS } from '../utils/whatsapp';
import { ResilientImage } from './ResilientImage';
import { Reveal } from './Reveal';

const WORK_GALLERY_ITEMS = [
  {
    defaultSrc: DEFAULT_WORK_PHOTO_URLS[0],
    alt: 'Tainara Lopez em reunião de atendimento consultivo com cliente usando pasta do Blue Tree Hotels',
  },
  {
    defaultSrc: DEFAULT_WORK_PHOTO_URLS[1],
    alt: 'Tainara Lopez planejando e organizando eventos no notebook com uniforme do hotel',
  },
  {
    defaultSrc: DEFAULT_WORK_PHOTO_URLS[2],
    alt: 'Tainara Lopez cuidando da montagem das mesas e taças na sala de eventos',
  },
  {
    defaultSrc: DEFAULT_WORK_PHOTO_URLS[3],
    alt: 'Tainara Lopez na recepção do Blue Tree Towers Caxias do Sul pronta para receber convidados',
  },
] as const;

interface WorkSectionProps {
  photoUrls?: string[];
}

const DIFFERENTIALS = [
  {
    number: '01',
    title: 'Atendimento próximo',
    description: 'Entender as necessidades de cada cliente desde a primeira conversa.',
    Icon: HeartHandshake,
  },
  {
    number: '02',
    title: 'Cuidado em cada detalhe',
    description: 'Acompanhar solicitações, planejamento e organização junto ao hotel.',
    Icon: ClipboardCheck,
  },
  {
    number: '03',
    title: 'Presença e suporte',
    description: 'Acompanhar o evento e auxiliar na resolução de imprevistos.',
    Icon: ShieldCheck,
  },
] as const;

export function WorkSection({ photoUrls }: WorkSectionProps) {
  return (
    <section
      id="meu-trabalho"
      className="scroll-mt-16 bg-[#0E151E] text-[#F4F6F9] py-20 lg:py-28 border-b border-white/8"
    >
      <div className="max-w-[1200px] mx-auto px-6">
        <Reveal>
          <div className="max-w-3xl">
            <div className="flex items-center gap-3">
              <span aria-hidden="true" className="w-8 h-px bg-[#C87A43]" />
              <p className="font-sans text-xs font-medium tracking-[0.06em] text-[#E0965E]">
                Presença humana e relacionamento
              </p>
            </div>
            <h2 className="mt-4 font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold leading-[1.12] tracking-[-0.025em] text-white">
              Por trás de cada evento, existe alguém cuidando dos detalhes.
            </h2>
          </div>
        </Reveal>

        <Reveal delayMs={60}>
          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
            {DIFFERENTIALS.map(({ number, title, description, Icon }) => (
              <article
                key={number}
                className="group bg-[#121923] rounded-2xl border border-white/10 p-8 sm:p-9 transition-[transform,border-color] duration-200 hover:-translate-y-1 hover:border-[#C87A43]/45 flex flex-col justify-between"
              >
                <div className="flex items-center justify-between gap-4">
                  <span className="font-display text-4xl font-light text-[#E0965E] tabular-nums leading-none tracking-[-0.03em]">
                    {number}
                  </span>
                  <div className="w-10 h-10 rounded-xl border border-white/10 bg-[#0E151E] flex items-center justify-center text-[#E0965E] transition-colors duration-200 group-hover:border-[#C87A43]/40">
                    <Icon className="w-5 h-5" strokeWidth={1.5} aria-hidden="true" />
                  </div>
                </div>

                <div className="mt-8">
                  <h3 className="font-display text-xl font-semibold tracking-[-0.015em] text-white">
                    {title}
                  </h3>
                  <p className="mt-2.5 font-sans text-sm sm:text-[0.95rem] font-normal text-[#A8B4C0] leading-[1.65]">
                    {description}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </Reveal>

        <Reveal delayMs={120}>
          <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-5">
            {WORK_GALLERY_ITEMS.map((photo, index) => {
              const customSrc = photoUrls?.[index]?.trim();
              const resolvedSrc = customSrc || photo.defaultSrc;
              return (
                <div
                  key={`${index}-${resolvedSrc}`}
                  className="group relative rounded-2xl overflow-hidden border border-white/10 bg-[#090D12] aspect-[4/3]"
                >
                  <ResilientImage
                    src={resolvedSrc}
                    alt={photo.alt}
                    className="w-full h-full object-cover object-top transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
                  />
                </div>
              );
            })}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
