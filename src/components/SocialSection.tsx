import { ArrowUpRight, Instagram } from 'lucide-react';
import type { SocialPostRecord } from '../types';
import { CONTACT_INFO, sanitizeHttpsUrl } from '../utils/whatsapp';
import { ResilientImage } from './ResilientImage';
import { Reveal } from './Reveal';

interface SocialSectionProps {
  posts: SocialPostRecord[];
  instagramHandle?: string;
  instagramUrl?: string;
}

export function SocialSection({
  posts,
  instagramHandle,
  instagramUrl,
}: SocialSectionProps) {
  const visiblePosts = posts.slice(0, 6);
  const resolvedHandle = instagramHandle?.trim() || CONTACT_INFO.instagramHandle;
  const resolvedUrl = sanitizeHttpsUrl(instagramUrl, CONTACT_INFO.instagramUrl);

  return (
    <section
      id="instagram"
      className="scroll-mt-16 bg-[#0E151E] text-[#F4F6F9] py-20 lg:py-28 border-b border-white/8"
    >
      <div className="max-w-[1200px] mx-auto px-6">
        <Reveal>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <div className="flex items-center gap-3">
                <span aria-hidden="true" className="w-8 h-px bg-[#C87A43]" />
                <p className="font-sans text-xs font-medium tracking-[0.06em] text-[#E0965E]">
                  Instagram <span aria-hidden="true" className="mx-1.5">·</span> {resolvedHandle}
                </p>
              </div>
              <h2 className="mt-4 font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold leading-[1.12] tracking-[-0.025em] text-white">
                Um pouco mais sobre o meu trabalho.
              </h2>
              <p className="mt-4 font-sans text-base font-normal text-[#B4BFC9] leading-[1.6]">
                Acompanhe os bastidores, os eventos e as experiências que fazem parte da minha rotina.
              </p>
            </div>

            <a
              href={resolvedUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-xl border border-white/20 bg-white/[0.03] text-white text-sm font-medium hover:border-[#C87A43]/60 hover:bg-white/[0.06] transition-colors duration-150 whitespace-nowrap shrink-0 self-start md:self-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E0965E]"
            >
              <Instagram className="w-4 h-4 text-[#E0965E]" aria-hidden="true" />
              Me acompanhe no Instagram
            </a>
          </div>
        </Reveal>

        <Reveal delayMs={80}>
          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
            {visiblePosts.map((post) => (
              <article
                key={post.id}
                className="group bg-[#121923] rounded-2xl border border-white/10 overflow-hidden flex flex-col transition-[transform,border-color] duration-200 hover:-translate-y-1 hover:border-[#C87A43]/45"
              >
                <div className="aspect-[4/3] overflow-hidden bg-[#090D12]">
                  <ResilientImage
                    src={post.imageUrl}
                    alt={post.caption}
                    className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                  />
                </div>

                <div className="p-7 flex-1 flex flex-col justify-between gap-5">
                  <p className="font-sans text-sm font-normal text-[#B4BFC9] leading-[1.6]">
                    {post.caption}
                  </p>

                  <a
                    href={sanitizeHttpsUrl(post.postUrl, CONTACT_INFO.instagramUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-sans text-sm font-medium text-white hover:text-[#E0965E] transition-colors w-fit"
                  >
                    Ver publicação
                    <ArrowUpRight className="w-4 h-4 text-[#E0965E]" aria-hidden="true" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
