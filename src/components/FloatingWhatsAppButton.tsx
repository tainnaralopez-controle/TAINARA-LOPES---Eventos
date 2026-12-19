import { MessageCircle } from 'lucide-react';
import { buildWhatsAppUrl } from '../utils/whatsapp';

interface FloatingWhatsAppButtonProps {
  whatsappPhone?: string;
}

export function FloatingWhatsAppButton({
  whatsappPhone,
}: FloatingWhatsAppButtonProps) {
  return (
    <a
      href={buildWhatsAppUrl(undefined, whatsappPhone)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Conversar com Tainara pelo WhatsApp"
      className="fixed bottom-4 right-4 z-40 inline-flex items-center justify-center gap-2 w-11 h-11 sm:w-auto sm:h-10 sm:px-3.5 rounded-xl bg-[#10161E]/92 backdrop-blur-md text-white border border-[#C87A43]/45 shadow-[0_10px_28px_-8px_rgba(0,0,0,0.65)] hover:bg-[#161F2B] hover:border-[#E0965E] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E0965E]"
    >
      <MessageCircle className="w-4 h-4 text-[#E0965E] shrink-0" strokeWidth={1.7} aria-hidden="true" />
      <span className="text-xs font-medium tracking-wide whitespace-nowrap hidden sm:inline">
        WhatsApp
      </span>
    </a>
  );
}
