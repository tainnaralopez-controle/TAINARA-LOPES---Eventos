import { Reveal } from './Reveal';
import { ResilientImage } from './ResilientImage';

interface SpaceVisualSlot {
  number: string;
  title: string;
  imageUrl: string;
  imageAlt: string;
}

const SPACE_SLOTS: SpaceVisualSlot[] = [
  {
    number: '01',
    title: 'Reuniões e encontros executivos',
    imageUrl: '/assets/aistudio/image_3da5969d.png',
    imageAlt: 'Sala executiva preparada para reuniões e encontros no Blue Tree Towers Caxias do Sul',
  },
  {
    number: '02',
    title: 'Treinamentos e palestras',
    imageUrl: '/assets/aistudio/image_6b770c8f.png',
    imageAlt: 'Sala de eventos organizada para treinamentos e palestras no Blue Tree Towers Caxias do Sul',
  },
  {
    number: '03',
    title: 'Eventos e convenções',
    imageUrl: '/assets/aistudio/image_1cbfaf61.png',
    imageAlt: 'Foyer e entrada das salas de eventos no Blue Tree Towers Caxias do Sul',
  },
];

export function SpacesShowcaseSection() {
  return (
    <section
      id="espacos"
      className="scroll-mt-16 bg-[#F8F5EE] text-[#16252C] py-12 sm:py-16 md:py-20 lg:py-24 border-b border-[#E6E0D4]"
    >
      <div className="max-w-[1160px] mx-auto px-5 md:px-6">
        <Reveal>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 md:gap-6">
            <div className="max-w-xl">
              <div className="flex items-center gap-2.5 md:gap-3">
                <span aria-hidden="true" className="w-6 md:w-7 h-px bg-[#B4343C]" />
                <p className="font-sans text-xs font-medium tracking-[0.06em] text-[#12486B]">
                  Espaços
                </p>
              </div>
              <h2 className="mt-3 md:mt-4 font-display text-[1.65rem] sm:text-3xl lg:text-[2.25rem] font-semibold leading-[1.15] tracking-[-0.02em] text-[#0B2E3C]">
                Encontros que merecem o espaço certo.
              </h2>
            </div>

            <p className="font-sans text-[0.9375rem] md:text-[0.9375rem] text-[#465760] leading-[1.6] md:max-w-[34ch]">
              Diferentes ambientes e possibilidades para receber seu evento.
            </p>
          </div>
        </Reveal>

        <div className="mt-8 md:mt-12 grid grid-cols-1 md:grid-cols-3 gap-7 lg:gap-8">
          {SPACE_SLOTS.map((slot, index) => (
            <Reveal key={slot.number} delayMs={index * 60}>
              <figure className="group flex flex-col">
                <div className="rounded-lg overflow-hidden border border-[#DDD5C7] bg-[#EFEADF] aspect-[16/10] md:aspect-[4/3]">
                  <ResilientImage
                    src={slot.imageUrl}
                    alt={slot.imageAlt}
                    className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
                  />
                </div>
                <figcaption className="mt-3 md:mt-4 pt-3 border-t border-[#DDD5C7] flex items-baseline gap-2.5">
                  <span className="font-display text-xs font-semibold text-[#B4343C] tabular-nums shrink-0">
                    {slot.number}
                  </span>
                  <span className="font-display text-[0.975rem] md:text-[1rem] font-semibold leading-[1.3] tracking-[-0.015em] text-[#0B2E3C]">
                    {slot.title}
                  </span>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
