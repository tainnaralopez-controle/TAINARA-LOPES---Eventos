import { ArrowRight, MessageCircle } from 'lucide-react';
import { buildWhatsAppUrl } from '../utils/whatsapp';
import { ResilientImage } from './ResilientImage';
import { Reveal } from './Reveal';

const DEFAULT_HERO_IMAGE = '/assets/aistudio/image_0455cdc7.png';

interface HeroSectionProps {
  whatsappPhone?: string;
  heroImageUrl?: string;
}

export function HeroSection({
  whatsappPhone,
  heroImageUrl,
}: HeroSectionProps) {
  const whatsappUrl = buildWhatsAppUrl(undefined, whatsappPhone);
  const imageSrc = heroImageUrl?.trim() ? heroImageUrl.trim() : DEFAULT_HERO_IMAGE;

  return (
    <section
      id="inicio"
      className="scroll-mt-16 bg-[#0B2E3C] text-[#FAF8F4] py-10 sm:py-14 md:py-20 lg:py-24 border-b border-white/10"
    >
      <div className="max-w-[1160px] mx-auto px-5 md:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 md:gap-10 lg:gap-12 items-center">
          <Reveal className="lg:col-span-6">
            <div className="flex flex-col md:flex-row md:items-center gap-1.5 md:gap-3">
              <div className="flex items-center gap-2.5 md:gap-3">
                <span aria-hidden="true" className="w-6 md:w-7 h-px bg-[#B4343C] shrink-0" />
                <p className="font-sans text-[0.7rem] md:text-xs font-medium tracking-[0.14em] text-[#D4E0E5]">
                  EVENTOS <span aria-hidden="true" className="hidden md:inline mx-1.5 text-white/35">·</span>{' '}
                  <span className="hidden md:inline">BLUE TREE TOWERS CAXIAS DO SUL</span>
                </p>
              </div>
              <p className="md:hidden font-sans text-[0.7rem] font-medium tracking-[0.12em] text-[#B8CCD4] pl-[34px]">
                BLUE TREE TOWERS CAXIAS DO SUL
              </p>
            </div>

            <h1 className="mt-4 md:mt-6 font-display text-[1.85rem] sm:text-[2.35rem] md:text-[2.6rem] lg:text-[3rem] font-semibold leading-[1.15] md:leading-[1.12] tracking-[-0.025em] text-[#FAF8F4] max-w-[17ch]">
              Seu próximo evento merece o espaço certo.
            </h1>

            <p className="mt-4 md:mt-5 font-sans text-[0.9375rem] md:text-base text-[#CBD9DF] leading-[1.6] md:leading-[1.65] max-w-[48ch]">
              Está planejando um encontro, treinamento ou evento corporativo? Conte-me sobre sua ideia. Vou ajudar você a encontrar o espaço e a configuração mais adequados no Blue Tree Towers Caxias do Sul.
            </p>

            <div className="mt-6 md:mt-9 flex flex-col sm:flex-row sm:items-center gap-3 md:gap-6">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto min-h-[48px] md:min-h-0 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-[#F8F5EE] text-[#0B2E3C] font-sans text-sm font-semibold hover:bg-white transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F8F5EE]"
              >
                <MessageCircle className="w-4 h-4 text-[#12486B]" strokeWidth={1.8} aria-hidden="true" />
                Conversar sobre meu evento
              </a>

              <a
                href="#espacos"
                className="w-full sm:w-auto min-h-[44px] md:min-h-0 inline-flex items-center justify-center sm:justify-start gap-1.5 py-2 text-sm font-medium text-[#DCE5E9] hover:text-white transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F8F5EE]"
              >
                Conhecer os espaços
                <ArrowRight className="w-4 h-4 text-[#D86A71]" strokeWidth={1.8} aria-hidden="true" />
              </a>
            </div>
          </Reveal>

          <Reveal delayMs={80} className="lg:col-span-6">
            <div className="w-full rounded-lg overflow-hidden bg-[#07202A] aspect-[16/10] sm:aspect-[4/3] lg:aspect-[5/4]">
              <ResilientImage
                src={imageSrc}
                alt="Área principal do Blue Tree Towers Caxias do Sul"
                className="w-full h-full object-cover"
              />
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
