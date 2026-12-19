import { Lock, MapPin } from 'lucide-react';
import type { SiteProfileSettings } from '../types';
import {
  buildWhatsAppUrl,
  CONTACT_INFO,
  sanitizeHttpsUrl,
  sanitizeMailtoEmail,
} from '../utils/whatsapp';

interface FooterProps {
  siteProfile: SiteProfileSettings;
  onOpenAdmin: () => void;
  onOpenPrivacy?: () => void;
}

export function Footer({ siteProfile, onOpenAdmin, onOpenPrivacy }: FooterProps) {
  const whatsappUrl = buildWhatsAppUrl(undefined, siteProfile.whatsappPhone);
  const email = sanitizeMailtoEmail(siteProfile.contactEmail);
  const instagramUrl = sanitizeHttpsUrl(
    siteProfile.instagramUrl,
    CONTACT_INFO.instagramUrl,
  );
  const locationAddress = siteProfile.locationAddress?.trim();
  const locationUrl = sanitizeHttpsUrl(siteProfile.locationUrl);

  return (
    <footer className="bg-[#07202A] text-[#C9D6DC] border-t border-white/10 pt-9 pb-[max(2.25rem,env(safe-area-inset-bottom))] md:py-10">
      <div className="max-w-[1160px] mx-auto px-5 md:px-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 md:gap-6">
          <div>
            <p className="font-display text-sm font-semibold text-[#FAF8F4]">
              {CONTACT_INFO.name}
            </p>
            <p className="mt-0.5 font-sans text-xs text-[#A9BCC5]">
              {CONTACT_INFO.role} <span aria-hidden="true" className="mx-1.5 text-white/30">·</span> {CONTACT_INFO.hotel}
            </p>
            {locationAddress && (
              <p className="mt-1 inline-flex items-center gap-1.5 font-sans text-xs text-[#95ABB5]">
                <MapPin className="w-3.5 h-3.5 text-[#D86A71] shrink-0" aria-hidden="true" />
                {locationUrl ? (
                  <a
                    href={locationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-white transition-colors"
                  >
                    {locationAddress}
                  </a>
                ) : (
                  <span>{locationAddress}</span>
                )}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 md:gap-6 font-sans text-xs font-medium">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[36px] inline-flex items-center md:min-h-0 hover:text-white transition-colors"
            >
              WhatsApp
            </a>
            <a
              href={instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[36px] inline-flex items-center md:min-h-0 hover:text-white transition-colors"
            >
              Instagram
            </a>
            <a
              href={`mailto:${email}`}
              className="min-h-[36px] inline-flex items-center md:min-h-0 hover:text-white transition-colors"
            >
              E-mail
            </a>
            {onOpenPrivacy && (
              <button
                type="button"
                onClick={onOpenPrivacy}
                className="min-h-[36px] inline-flex items-center md:min-h-0 text-[#95ABB5] hover:text-white transition-colors cursor-pointer"
              >
                Privacidade
              </button>
            )}
            <button
              type="button"
              onClick={onOpenAdmin}
              className="min-h-[36px] md:min-h-0 inline-flex items-center gap-1.5 text-[#95ABB5] hover:text-white transition-colors cursor-pointer"
            >
              <Lock className="w-3 h-3" aria-hidden="true" />
              Área administrativa
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
