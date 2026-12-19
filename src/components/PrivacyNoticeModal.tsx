import { useEffect } from 'react';
import { X } from 'lucide-react';
import { sanitizeMailtoEmail } from '../utils/whatsapp';

interface PrivacyNoticeModalProps {
  isOpen: boolean;
  onClose: () => void;
  contactEmail: string;
  whatsappPhone: string;
  whatsappUrl: string;
}

export function PrivacyNoticeModal({
  isOpen,
  onClose,
  contactEmail,
  whatsappPhone,
  whatsappUrl,
}: PrivacyNoticeModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const safeEmail = sanitizeMailtoEmail(contactEmail);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#07202A]/75 backdrop-blur-xs flex items-end md:items-center justify-center p-0 md:p-4 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl rounded-t-2xl md:rounded-2xl bg-[#FAF8F4] text-[#16252C] border border-[#DDD5C7] shadow-2xl px-5 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] md:p-8 my-0 md:my-8 max-h-[92dvh] md:max-h-[88vh] overflow-y-auto"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar aviso de privacidade"
          className="absolute top-3.5 right-3.5 md:top-4 md:right-4 w-10 h-10 md:w-9 md:h-9 rounded-lg text-[#465760] hover:bg-[#EFEADF] hover:text-[#0B2E3C] inline-flex items-center justify-center transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>

        <h2
          id="privacy-modal-title"
          className="font-display text-[1.375rem] md:text-2xl font-semibold text-[#0B2E3C] pr-10"
        >
          Aviso de Privacidade e Proteção de Dados
        </h2>
        <p className="mt-1.5 font-sans text-xs text-[#465760] leading-[1.6]">
          Transparência sobre como as informações são tratadas neste site, em atenção à Lei Geral de Proteção de Dados (LGPD — Lei nº 13.709/2018).
        </p>

        <div className="mt-6 space-y-5 font-sans text-sm text-[#314149] leading-[1.65]">
          <section className="space-y-1.5">
            <h3 className="font-display text-sm font-semibold text-[#0B2E3C]">
              1. Quais dados podem ser coletados
            </h3>
            <p>
              A navegação pela página não exige cadastro. Informações pessoais só são enviadas quando você opta por utilizar o formulário <strong>“Deixe sua avaliação”</strong> (nome, empresa opcional, nota, relato, identificação opcional do evento e até 3 fotos opcionais) ou ao iniciar contato direto pelo WhatsApp, e-mail ou Instagram.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="font-display text-sm font-semibold text-[#0B2E3C]">
              2. Finalidade do uso
            </h3>
            <p>
              Os dados enviados na avaliação são utilizados exclusivamente para análise interna e, somente quando houver sua autorização expressa e aprovação administrativa, para exibição pública do depoimento na página. Dados compartilhados em canais diretos servem apenas para atendimento comercial sobre eventos.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="font-display text-sm font-semibold text-[#0B2E3C]">
              3. Armazenamento e moderação
            </h3>
            <p>
              As avaliações recebidas são armazenadas em banco de dados em nuvem (Google Firebase / Cloud Firestore) com acesso restrito de leitura e moderação: avaliações pendentes ou rejeitadas não ficam públicas. O site não vende nem compartilha esses dados com terceiros para fins publicitários e não utiliza cookies de rastreamento comercial.
            </p>
            <p className="text-xs text-[#54666F]">
              Um registro técnico temporário pode ser mantido localmente no seu navegador apenas para evitar envios duplicados em sequência no formulário de avaliações.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="font-display text-sm font-semibold text-[#0B2E3C]">
              4. Consentimento e seus direitos
            </h3>
            <p>
              Nenhuma avaliação é publicada sem a marcação da caixa de autorização no envio. A qualquer momento, você pode solicitar confirmação de tratamento, acesso, correção, retirada de publicação ou exclusão definitiva dos seus dados pelos canais oficiais:
            </p>
            <div className="pt-1 space-y-1 text-sm">
              <p>
                <strong>E-mail:</strong>{' '}
                <a
                  href={`mailto:${safeEmail}`}
                  className="text-[#12486B] underline underline-offset-4 hover:text-[#0B2E3C]"
                >
                  {safeEmail}
                </a>
              </p>
              <p>
                <strong>WhatsApp:</strong>{' '}
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#12486B] underline underline-offset-4 hover:text-[#0B2E3C]"
                >
                  {whatsappPhone}
                </a>
              </p>
            </div>
          </section>

          <section className="pt-4 border-t border-[#DDD5C7] text-xs text-[#54666F] leading-[1.6]">
            Este texto tem caráter informativo sobre o funcionamento técnico atual da página e não substitui revisão jurídica formal caso a operação hoteleira possua políticas corporativas específicas adicionais.
          </section>
        </div>
      </div>
    </div>
  );
}
