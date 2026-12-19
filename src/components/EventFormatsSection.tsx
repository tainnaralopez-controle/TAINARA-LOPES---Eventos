import { useState } from 'react';
import {
  EVENT_FORMAT_CATEGORIES,
  getEventCategoryById,
} from '../data/eventSpaces';
import { ResilientImage } from './ResilientImage';
import { Reveal } from './Reveal';

export function EventFormatsSection() {
  const [activeId, setActiveId] = useState<string>(
    EVENT_FORMAT_CATEGORIES[0].id,
  );

  const activeCategory = getEventCategoryById(activeId);

  return (
    <section
      id="eventos"
      className="scroll-mt-16 bg-[#090D12] text-[#F4F6F9] py-20 lg:py-28 border-b border-white/8"
    >
      <div className="max-w-[1200px] mx-auto px-6">
        <Reveal>
          <div className="text-center max-w-3xl mx-auto">
            <p className="font-sans text-xs font-medium tracking-[0.06em] text-[#E0965E]">
              Formatos atendidos
            </p>
            <h2 className="mt-4 font-display text-3xl sm:text-4xl lg:text-[3rem] font-semibold leading-[1.12] tracking-[-0.025em] text-white">
              Um espaço para cada encontro.
            </h2>
            <p className="mt-4 font-sans text-base text-[#B4BFC9] leading-[1.6]">
              Selecione um formato ao lado para ver como a estrutura do hotel pode acolher o seu evento.
            </p>
          </div>
        </Reveal>

        <Reveal delayMs={80}>
          <div className="mt-14 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Left column: numbered interactive category list */}
            <div
              role="tablist"
              aria-label="Categorias de eventos"
              className="lg:col-span-5 flex flex-col gap-1.5"
            >
              {EVENT_FORMAT_CATEGORIES.map((category) => {
                const isActive = category.id === activeCategory.id;
                return (
                  <button
                    key={category.id}
                    type="button"
                    role="tab"
                    id={`tab-evento-${category.id}`}
                    aria-selected={isActive}
                    aria-controls={`panel-evento-${category.id}`}
                    onClick={() => setActiveId(category.id)}
                    className={`group w-full text-left flex items-center gap-4 px-5 py-4 rounded-xl border transition-all duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E0965E] ${
                      isActive
                        ? 'bg-[#121A24] border-[#C87A43]/60 text-white shadow-[0_0_28px_-14px_rgba(200,122,67,0.45)]'
                        : 'bg-transparent border-transparent text-[#9BA7B4] hover:bg-white/[0.03] hover:text-white'
                    }`}
                  >
                    <span
                      className={`font-display text-sm font-semibold tabular-nums shrink-0 transition-colors ${
                        isActive
                          ? 'text-[#E0965E]'
                          : 'text-[#C87A43]/70 group-hover:text-[#E0965E]'
                      }`}
                    >
                      {category.number}
                    </span>
                    <span className="font-display text-[0.95rem] font-medium leading-snug">
                      {category.title}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Right column: elevated showcase panel */}
            <div className="lg:col-span-7">
              <div
                key={activeCategory.id}
                role="tabpanel"
                id={`panel-evento-${activeCategory.id}`}
                aria-labelledby={`tab-evento-${activeCategory.id}`}
                className="rounded-2xl border border-[#C87A43]/35 bg-[#111822] overflow-hidden shadow-[0_24px_64px_-24px_rgba(0,0,0,0.75),0_0_48px_-24px_rgba(200,122,67,0.3)] transition-opacity duration-200"
              >
                <div className="p-7 sm:p-9 lg:p-10">
                  <div className="flex items-start justify-between gap-4">
                    <span
                      aria-hidden="true"
                      className="font-display text-5xl sm:text-6xl font-light text-[#E0965E] leading-none tabular-nums tracking-[-0.04em]"
                    >
                      {activeCategory.number}
                    </span>
                  </div>

                  <h3 className="mt-5 font-display text-2xl sm:text-[1.85rem] font-semibold leading-[1.2] tracking-[-0.02em] text-white">
                    {activeCategory.title}
                  </h3>

                  <p className="mt-3.5 font-sans text-base text-[#B8C2CC] leading-[1.65] max-w-[58ch]">
                    {activeCategory.summary}
                  </p>

                  <p className="mt-4 pt-4 border-t border-white/10 font-sans text-xs font-medium text-[#E0965E]/95">
                    {activeCategory.setupNote}
                  </p>
                </div>

                <div className="relative aspect-[16/9] bg-[#0B121A] overflow-hidden">
                  <ResilientImage
                    src={activeCategory.imageUrl}
                    alt={activeCategory.imageAlt}
                    className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] hover:scale-[1.03]"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#090D12]/85 via-[#090D12]/40 to-transparent"
                  />
                  <p className="absolute bottom-3.5 left-5 right-5 font-sans text-xs font-medium text-white/90">
                    {activeCategory.imageCaption}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
