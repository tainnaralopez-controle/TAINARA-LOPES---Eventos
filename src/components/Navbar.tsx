import { useEffect, useState } from 'react';
import { Menu, MessageCircle, X } from 'lucide-react';
import { buildWhatsAppUrl, CONTACT_INFO } from '../utils/whatsapp';

const NAV_ITEMS = [
  { href: '#espacos', label: 'Espaços' },
  { href: '#atendimento', label: 'Atendimento' },
  { href: '#avaliacoes', label: 'Avaliações' },
  { href: '#contato', label: 'Contato' },
] as const;

interface NavbarProps {
  whatsappPhone?: string;
}

export function Navbar({ whatsappPhone }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const whatsappUrl = buildWhatsAppUrl(undefined, whatsappPhone);

  useEffect(() => {
    function handleScroll() {
      setScrolled(window.scrollY > 12);
    }
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-40 transition-colors duration-200 backdrop-blur-md ${
        scrolled
          ? 'bg-[#F8F5EE]/96 border-b border-[#DDD5C7]'
          : 'bg-[#F8F5EE]/92 border-b border-[#E8E2D7]'
      }`}
    >
      <div className="max-w-[1160px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
        <a
          href="#inicio"
          className="font-display text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#0B2E3C] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#12486B]"
        >
          {CONTACT_INFO.name}
        </a>

        <nav
          aria-label="Navegação principal"
          className="hidden md:flex items-center gap-8 text-[0.875rem] font-medium text-[#465760]"
        >
          {NAV_ITEMS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="py-1 border-b border-transparent hover:text-[#0B2E3C] hover:border-[#B4343C] transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#12486B]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden md:flex items-center shrink-0">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#0B2E3C] text-[#FAF8F4] text-xs font-semibold hover:bg-[#12486B] transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#12486B]"
          >
            <MessageCircle className="w-3.5 h-3.5" strokeWidth={1.7} aria-hidden="true" />
            Falar pelo WhatsApp
          </a>
        </div>

        <div className="flex md:hidden items-center gap-1 shrink-0">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Falar pelo WhatsApp"
            className="inline-flex items-center justify-center w-11 h-11 rounded-lg bg-[#0B2E3C] text-[#FAF8F4] hover:bg-[#12486B] transition-colors focus-visible:outline-2 focus-visible:outline-[#12486B]"
          >
            <MessageCircle className="w-4 h-4" strokeWidth={1.8} aria-hidden="true" />
          </a>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-menu"
            aria-label={mobileOpen ? 'Fechar menu' : 'Abrir menu'}
            className="inline-flex items-center justify-center w-11 h-11 rounded-lg text-[#0B2E3C] hover:bg-[#EFEADF] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#12486B]"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          id="mobile-nav-menu"
          aria-label="Menu móvel"
          className="md:hidden border-t border-[#DDD5C7] bg-[#F8F5EE] px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-1 shadow-[0_14px_28px_-14px_rgba(11,46,60,0.22)]"
        >
          {NAV_ITEMS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="flex items-center min-h-[44px] py-2 text-base font-medium text-[#16252C] hover:text-[#12486B] transition-colors"
            >
              {item.label}
            </a>
          ))}
          <div className="pt-3">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileOpen(false)}
              className="inline-flex w-full items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#0B2E3C] text-[#FAF8F4] text-sm font-semibold hover:bg-[#12486B] transition-colors"
            >
              <MessageCircle className="w-4 h-4" strokeWidth={1.7} aria-hidden="true" />
              Falar pelo WhatsApp
            </a>
          </div>
        </nav>
      )}
    </header>
  );
}
