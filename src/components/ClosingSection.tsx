import { Instagram, Mail, MessageCircle, Phone } from 'lucide-react';
import type { SiteProfileSettings } from '../types';
import {
  buildWhatsAppUrl,
  CONTACT_INFO,
  DEFAULT_CLOSING_PORTRAIT,
  sanitizeHttpsUrl,
  sanitizeMailtoEmail,
} from '../utils/whatsapp';
import { ResilientImage } from './ResilientImage';
import { Reveal } from './Reveal';

interface ClosingSectionProps {
  siteProfile: SiteProfileSettings;
}

export function ClosingSection({ siteProfile }: ClosingSectionProps) {
  const phoneDisplay =
    siteProfile.whatsappPhone?.trim() || CONTACT_INFO.whatsappDisplay;
  const whatsappUrl = buildWhatsAppUrl(undefined, phoneDisplay);
  const email = sanitizeMailtoEmail(siteProfile.contactEmail);
  const instagramHandle =
    siteProfile.instagramHandle?.trim() || CONTACT_INFO.instagramHandle;
  const instagramUrl = sanitizeHttpsUrl(
    siteProfile.instagramUrl,
    CONTACT_INFO.instagramUrl,
  );
  const visualSrc = siteProfile.closingPortraitUrl?.trim()
    ? siteProfile.closingPortraitUrl.trim()
    : DEFAULT_CLOSING_PORTRAIT;

  return (
    <section
      id="contato"
      className="scroll-mt-16 bg-[#0B2E3C] text-[#FAF8F4] py-12 sm:py-16 md:py-20 lg:py-24"
    >
      <div className="max-w-[1160px] mx-auto px-5 md:px-6">
        <Reveal>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10 lg:gap-14 items-center">
            <div className="md:col-span-5 flex justify-start">
              <div className="rounded-lg overflow-hidden border border-white/15 bg-[#07202A] w-full max-w-[390px] aspect-[5/4]">
                <ResilientImage
                  src={visualSrc}
                  alt="Tainara Lopez pronta para conversar sobre seu evento no Blue Tree Towers Caxias do Sul"
                  className="w-full h-full object-cover object-top"
                />
              </div>
            </div>

            <div className="md:col-span-7">
              <div className="flex items-center gap-3">
                <span aria-hidden="true" className="w-7 h-px bg-[#B4343C] shrink-0" />
                <p className="font-sans text-xs font-medium tracking-[0.06em] text-[#D4E0E5]">
                  Contato <span aria-hidden="true" className="mx-1 text-white/35">·</span> {CONTACT_INFO.name}
                </p>
              </div>
              <h2 className="mt-3.5 md:mt-4 font-display text-[1.65rem] sm:text-[1.85rem] md:text-3xl lg:text-[2.5rem] font-semibold leading-[1.14] md:leading-[1.12] tracking-[-0.025em] text-[#FAF8F4] max-w-lg">
                Vamos planejar seu próximo evento?
              </h2>
              <p className="mt-3.5 md:mt-4 font-sans text-[0.9375rem] md:text-base text-[#CBD9DF] leading-[1.62] md:leading-[1.65] max-w-[46ch]">
                Conte-me sobre seu projeto. Será um prazer apresentar as possibilidades do Blue Tree Towers Caxias do Sul.
              </p>

              <div className="mt-7 md:mt-8">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto min-h-[48px] md:min-h-0 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-[#F8F5EE] text-[#0B2E3C] font-sans text-sm font-semibold hover:bg-white transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F8F5EE]"
                >
                  <MessageCircle className="w-4 h-4 text-[#12486B]" strokeWidth={1.8} aria-hidden="true" />
                  Fale comigo pelo WhatsApp
                </a>
              </div>
            </div>
          </div>

          <div className="mt-9 pt-7 md:mt-12 md:pt-8 border-t border-white/12 grid grid-cols-1 md:grid-cols-3 gap-5 md:gap-6 lg:gap-10 text-sm">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 md:w-9 md:h-9 rounded-lg border border-white/18 flex items-center justify-center shrink-0">
                <Phone className="w-4 h-4 text-[#D4E0E5]" strokeWidth={1.6} aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <span className="font-sans text-xs text-[#A9BCC5] block">WhatsApp</span>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-0.5 min-h-[36px] inline-flex items-center md:min-h-0 md:inline-block font-sans font-medium text-[#FAF8F4] hover:text-white underline-offset-4 hover:underline whitespace-nowrap"
                >
                  {phoneDisplay}
                </a>
              </div>
            </div>

            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 md:w-9 md:h-9 rounded-lg border border-white/18 flex items-center justify-center shrink-0">
                <Mail className="w-4 h-4 text-[#D4E0E5]" strokeWidth={1.6} aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <span className="font-sans text-xs text-[#A9BCC5] block">E-mail</span>
                <a
                  href={`mailto:${email}`}
                  className="mt-0.5 min-h-[36px] inline-flex items-center md:min-h-0 md:block font-sans font-medium text-[#FAF8F4] hover:text-white underline-offset-4 hover:underline break-all sm:break-normal md:truncate"
                >
                  {email}
                </a>
              </div>
            </div>

            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 md:w-9 md:h-9 rounded-lg border border-white/18 flex items-center justify-center shrink-0">
                <Instagram className="w-4 h-4 text-[#D4E0E5]" strokeWidth={1.6} aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <span className="font-sans text-xs text-[#A9BCC5] block">Instagram</span>
                <a
                  href={instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-0.5 min-h-[36px] inline-flex items-center md:min-h-0 md:inline-block font-sans font-medium text-[#FAF8F4] hover:text-white underline-offset-4 hover:underline whitespace-nowrap"
                >
                  {instagramHandle}
                </a>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
