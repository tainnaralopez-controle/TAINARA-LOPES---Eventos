import { Reveal } from './Reveal';

const SERVICE_STEPS = [
  {
    number: '01',
    title: 'Conte sobre seu evento.',
    description:
      'Informe a data prevista, o formato e o número aproximado de participantes. Também podemos agendar uma visita para você conhecer os espaços antes da contratação.',
  },
  {
    number: '02',
    title: 'Encontre o espaço adequado.',
    description:
      'Indicamos os ambientes e as montagens que melhor acolhem seu encontro.',
  },
  {
    number: '03',
    title: 'Receba sua proposta.',
    description: 'Condições comerciais claras para avançar com tranquilidade.',
  },
] as const;

export function ContractingStepsSection() {
  return (
    <section
      id="atendimento"
      className="scroll-mt-16 bg-white text-[#16252C] py-12 sm:py-16 md:py-20 lg:py-24 border-b border-[#E6E0D4]"
    >
      <div className="max-w-[1160px] mx-auto px-5 md:px-6">
        <Reveal>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-3">
                <span aria-hidden="true" className="w-7 h-px bg-[#B4343C]" />
                <p className="font-sans text-xs font-medium tracking-[0.06em] text-[#12486B]">
                  Atendimento
                </p>
              </div>
              <h2 className="mt-3.5 md:mt-4 font-display text-[1.55rem] sm:text-[1.75rem] md:text-3xl lg:text-[2.25rem] font-semibold leading-[1.16] md:leading-[1.15] tracking-[-0.02em] text-[#0B2E3C]">
                Da primeira conversa à proposta.
              </h2>
            </div>
          </div>
        </Reveal>

        <div className="mt-9 md:mt-12 grid grid-cols-1 md:grid-cols-[1.35fr_1fr_1fr] gap-7 md:gap-10 lg:gap-12">
          {SERVICE_STEPS.map((step, index) => (
            <Reveal key={step.number} delayMs={index * 60}>
              <div className="pt-5 md:pt-6 border-t border-[#DDD5C7]">
                <div className="flex items-center gap-3">
                  <span className="font-display text-[1.75rem] md:text-3xl font-medium text-[#12486B] tabular-nums leading-none tracking-[-0.03em]">
                    {step.number}
                  </span>
                  <span aria-hidden="true" className="w-5 h-px bg-[#B4343C]" />
                </div>

                <h3 className="mt-3.5 md:mt-4 font-display text-[1.0625rem] font-semibold leading-[1.3] tracking-[-0.015em] text-[#0B2E3C]">
                  {step.title}
                </h3>

                <p className="mt-2 font-sans text-[0.9375rem] md:text-sm text-[#465760] leading-[1.62] md:leading-[1.65] max-w-none md:max-w-[40ch]">
                  {step.description}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
