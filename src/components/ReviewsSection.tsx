import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type TouchEvent,
} from 'react';
import {
  ArrowUpRight,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type { ReviewRecord } from '../types';
import { compressImageFile, MEDIA_LIMITS } from '../utils/imageUpload';
import { calculateReviewStats } from '../utils/reviews';
import { REVIEW_LIMITS, validateReviewInput } from '../utils/validation';
import { Reveal } from './Reveal';

interface ReviewsSectionProps {
  reviews: ReviewRecord[];
  loading: boolean;
  loadError: string | null;
  onSubmitReview: (payload: {
    clientName: string;
    company: string;
    rating: number;
    comment: string;
    eventReference: string;
    consentToPublish: boolean;
    photo1Url: string;
    photo2Url: string;
    photo3Url: string;
  }) => Promise<void>;
  onOpenPrivacy?: () => void;
}

const REVIEW_COOLDOWN_KEY = 'btt_review_cd';

function readStoredCooldownMs(): number | null {
  try {
    const raw = window.localStorage.getItem(REVIEW_COOLDOWN_KEY);
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
}

function writeStoredCooldownMs(timestampMs: number): void {
  try {
    window.localStorage.setItem(REVIEW_COOLDOWN_KEY, String(timestampMs));
  } catch {
    // Ignore storage restriction errors (private browsing)
  }
}

const STAR_VALUES = [1, 2, 3, 4, 5] as const;

export function ReviewsSection({
  reviews,
  loading,
  loadError,
  onSubmitReview,
  onOpenPrivacy,
}: ReviewsSectionProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [formOpen, setFormOpen] = useState(false);

  const [clientName, setClientName] = useState('');
  const [company, setCompany] = useState('');
  const [rating, setRating] = useState<number>(0);
  const [hoveredRating, setHoveredRating] = useState<number>(0);
  const [comment, setComment] = useState('');
  const [eventReference, setEventReference] = useState('');
  const [consentToPublish, setConsentToPublish] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [photoUrls, setPhotoUrls] = useState<string[]>([]);
  const [processingPhotos, setProcessingPhotos] = useState(false);
  const [photoUploadError, setPhotoUploadError] = useState<string | null>(null);
  const [lightboxPhoto, setLightboxPhoto] = useState<{ src: string; alt: string } | null>(null);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const formOpenedAtRef = useRef<number>(Date.now());
  const lastSubmittedAtRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const replaceFileInputRef = useRef<HTMLInputElement | null>(null);
  const replacingPhotoIdxRef = useRef<number | null>(null);
  const touchStartXRef = useRef<number | null>(null);

  const stats = useMemo(() => calculateReviewStats(reviews), [reviews]);

  const safeIndex =
    reviews.length > 0 ? Math.min(activeIndex, reviews.length - 1) : 0;
  const activeReview = reviews.length > 0 ? reviews[safeIndex] : null;

  useEffect(() => {
    if (formOpen) {
      formOpenedAtRef.current = Date.now();
      setSubmittedSuccess(false);
      setSubmitError(null);
      setErrors({});
    }
  }, [formOpen]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        if (lightboxPhoto) {
          setLightboxPhoto(null);
        } else if (formOpen) {
          setFormOpen(false);
        }
      }
    }
    if (formOpen || lightboxPhoto) {
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }
  }, [formOpen, lightboxPhoto]);

  function openReviewModal() {
    setFormOpen(true);
  }

  function handlePrevReview() {
    if (reviews.length <= 1) return;
    setActiveIndex((prev) => (prev - 1 + reviews.length) % reviews.length);
  }

  function handleNextReview() {
    if (reviews.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % reviews.length);
  }

  function handleReviewTouchStart(event: TouchEvent<HTMLElement>) {
    if (reviews.length <= 1) return;
    touchStartXRef.current = event.changedTouches[0]?.clientX ?? null;
  }

  function handleReviewTouchEnd(event: TouchEvent<HTMLElement>) {
    if (reviews.length <= 1 || touchStartXRef.current === null) return;
    const endX = event.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const deltaX = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(deltaX) >= 45) {
      if (deltaX < 0) {
        handleNextReview();
      } else {
        handlePrevReview();
      }
    }
  }

  async function handlePhotoFilesSelected(event: ChangeEvent<HTMLInputElement>) {
    const fileList = event.target.files;
    if (!fileList || fileList.length === 0) return;

    setPhotoUploadError(null);
    const remainingSlots = MEDIA_LIMITS.REVIEW_MAX_PHOTOS - photoUrls.length;
    if (remainingSlots <= 0) {
      setPhotoUploadError(
        `Você já adicionou o limite de ${MEDIA_LIMITS.REVIEW_MAX_PHOTOS} fotos.`,
      );
      event.target.value = '';
      return;
    }

    const selectedFiles = Array.from(fileList).slice(0, remainingSlots);
    const skippedExtra = fileList.length > remainingSlots;

    setProcessingPhotos(true);
    try {
      const compressedList: string[] = [];
      for (const file of selectedFiles) {
        const result = await compressImageFile(file, {
          maxDimension: 900,
          maxChars: MEDIA_LIMITS.REVIEW_PHOTO_MAX_CHARS,
        });
        compressedList.push(result.dataUrl);
      }
      setPhotoUrls((prev) =>
        [...prev, ...compressedList].slice(0, MEDIA_LIMITS.REVIEW_MAX_PHOTOS),
      );
      if (skippedExtra) {
        setPhotoUploadError(
          `Limite de ${MEDIA_LIMITS.REVIEW_MAX_PHOTOS} fotos por avaliação. As primeiras ${remainingSlots} foram adicionadas.`,
        );
      }
    } catch (err) {
      setPhotoUploadError(
        err instanceof Error
          ? err.message
          : 'Não foi possível preparar uma das fotos selecionadas.',
      );
    } finally {
      setProcessingPhotos(false);
      event.target.value = '';
    }
  }

  function removeAttachedPhoto(indexToRemove: number) {
    setPhotoUploadError(null);
    setPhotoUrls((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  }

  function triggerReplacePhoto(indexToReplace: number) {
    replacingPhotoIdxRef.current = indexToReplace;
    replaceFileInputRef.current?.click();
  }

  async function handleReplacePhotoSelected(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    const targetIdx = replacingPhotoIdxRef.current;
    replacingPhotoIdxRef.current = null;
    if (!file || targetIdx === null) return;

    setPhotoUploadError(null);
    setProcessingPhotos(true);
    try {
      const result = await compressImageFile(file, {
        maxDimension: 900,
        maxChars: MEDIA_LIMITS.REVIEW_PHOTO_MAX_CHARS,
      });
      setPhotoUrls((prev) =>
        prev.map((item, idx) => (idx === targetIdx ? result.dataUrl : item)),
      );
    } catch (err) {
      setPhotoUploadError(
        err instanceof Error
          ? err.message
          : 'Não foi possível substituir a fotografia selecionada.',
      );
    } finally {
      setProcessingPhotos(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);
    setSubmittedSuccess(false);

    const nowMs = Date.now();
    const storedLastMs = readStoredCooldownMs();
    const effectiveLastMs =
      lastSubmittedAtRef.current !== null && storedLastMs !== null
        ? Math.max(lastSubmittedAtRef.current, storedLastMs)
        : (lastSubmittedAtRef.current ?? storedLastMs);

    const validation = validateReviewInput(
      {
        clientName,
        company,
        rating,
        comment,
        eventReference,
        consentToPublish,
        honeypot,
        photoUrls,
      },
      {
        elapsedMs: nowMs - formOpenedAtRef.current,
        lastSubmittedAtMs: effectiveLastMs,
        nowMs,
      },
    );

    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await onSubmitReview(validation.sanitized);
      const sentAt = Date.now();
      lastSubmittedAtRef.current = sentAt;
      writeStoredCooldownMs(sentAt);
      setSubmittedSuccess(true);
      setClientName('');
      setCompany('');
      setRating(0);
      setHoveredRating(0);
      setComment('');
      setEventReference('');
      setConsentToPublish(false);
      setHoneypot('');
      setPhotoUrls([]);
      setPhotoUploadError(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch {
      setSubmitError(
        'Não foi possível registrar sua avaliação agora. Por favor, tente novamente em instantes.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      id="avaliacoes"
      className="scroll-mt-16 bg-[#F8F5EE] py-10 sm:py-14 md:py-16 lg:py-20"
    >
      <div className="max-w-[1160px] mx-auto px-5 md:px-6">
        <Reveal>
          <div className="rounded-xl md:rounded-2xl bg-[#0B2E3C] text-[#FAF8F4] px-5 py-8 sm:px-7 sm:py-10 md:px-10 md:py-12 lg:px-12 lg:py-14">
            <div className="max-w-2xl">
              <div className="flex items-center gap-3">
                <span aria-hidden="true" className="w-7 h-px bg-[#B4343C] shrink-0" />
                <p className="font-sans text-[0.72rem] font-medium tracking-[0.14em] text-[#D4E0E5]">
                  EXPERIÊNCIAS DE CLIENTES
                </p>
              </div>
              <h2 className="mt-3.5 md:mt-4 font-display text-[1.45rem] sm:text-[1.75rem] md:text-3xl lg:text-[2.15rem] font-semibold leading-[1.18] md:leading-[1.15] tracking-[-0.02em] text-[#FAF8F4]">
                A confiança também faz parte de cada evento.
              </h2>
              <p className="mt-2.5 font-sans text-sm md:text-base text-[#CBD9DF] leading-[1.6]">
                Conheça a experiência de quem já contou com nosso atendimento.
              </p>
            </div>

            {/* Top compact row: rating summary + invitation card */}
            <div className="mt-6 md:mt-8 grid grid-cols-1 md:grid-cols-2 gap-3.5 md:gap-5">
              <div
                data-testid="review-stats-summary"
                className="rounded-xl bg-[#F3EEE3] text-[#16252C] px-5 py-4 sm:px-6 sm:py-5 md:px-7 md:py-6 flex flex-col justify-center"
              >
                {stats.average !== null && stats.count > 0 ? (
                  <>
                    <div className="flex flex-wrap items-center gap-3.5">
                      <span className="font-display text-3xl sm:text-[2.125rem] font-semibold text-[#0B2E3C] tabular-nums leading-none">
                        {stats.average.toFixed(1).replace('.', ',')}
                      </span>
                      <div
                        className="flex items-center gap-1"
                        aria-label={`Nota média ${stats.average} de 5`}
                      >
                        {STAR_VALUES.map((star) => (
                          <Star
                            key={star}
                            className={`w-4 h-4 ${
                              star <= Math.round(stats.average ?? 0)
                                ? 'fill-[#A6814C] text-[#A6814C]'
                                : 'text-[#CBBFA8]'
                            }`}
                            aria-hidden="true"
                          />
                        ))}
                      </div>
                    </div>
                    <p className="mt-2 font-sans text-xs sm:text-sm text-[#465760] tabular-nums">
                      Nota geral · {stats.count}{' '}
                      {stats.count === 1 ? 'avaliação real' : 'avaliações reais'}
                    </p>
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-2.5">
                      <div className="flex items-center gap-1" aria-hidden="true">
                        {STAR_VALUES.map((star) => (
                          <Star
                            key={star}
                            className="w-4 h-4 text-[#CBBFA8]"
                            strokeWidth={1.6}
                          />
                        ))}
                      </div>
                      <span className="font-display text-sm font-semibold text-[#0B2E3C]">
                        Avaliações reais
                      </span>
                    </div>
                    <p className="mt-2 font-sans text-xs sm:text-sm text-[#465760]">
                      A nota geral será exibida após a publicação das primeiras avaliações.
                    </p>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={openReviewModal}
                className="group rounded-xl bg-[#F3EEE3] text-[#16252C] px-5 py-4 sm:px-6 sm:py-5 md:px-7 md:py-6 text-left flex items-center justify-between gap-4 min-h-[72px] md:min-h-0 hover:bg-[#FAF7F0] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FAF8F4]"
              >
                <div>
                  <h3 className="font-display text-[1.2rem] sm:text-[1.3rem] md:text-[1.4rem] font-semibold leading-[1.2] tracking-[-0.02em] text-[#0B2E3C]">
                    Sua opinião importa.
                  </h3>
                  <p className="mt-1 md:mt-1.5 font-sans text-xs md:text-sm text-[#465760]">
                    Compartilhe sua experiência conosco.
                  </p>
                </div>
                <ArrowUpRight
                  className="w-5 h-5 text-[#12486B] shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
              </button>
            </div>

            {/* Featured review card with discreet carousel when multiple real reviews exist */}
            <div className="mt-3.5 md:mt-5 rounded-xl bg-[#F3EEE3] text-[#16252C] px-5 py-5 sm:px-6 sm:py-6 md:px-8 md:py-7">
              {loading ? (
                <p className="font-sans text-sm text-[#465760]">
                  Carregando avaliações publicadas...
                </p>
              ) : loadError ? (
                <p className="font-sans text-sm text-[#465760]">{loadError}</p>
              ) : !activeReview ? (
                <div data-testid="reviews-empty-state">
                  <div className="flex items-center gap-1" aria-hidden="true">
                    {STAR_VALUES.map((star) => (
                      <Star
                        key={star}
                        className="w-4 h-4 text-[#CBBFA8]"
                        strokeWidth={1.6}
                      />
                    ))}
                  </div>
                  <h3 className="mt-4 font-display text-lg sm:text-xl font-semibold text-[#0B2E3C]">
                    Uma experiência que merece ser compartilhada.
                  </h3>
                  <p className="mt-1.5 font-sans text-sm text-[#465760]">
                    Espaço reservado para depoimento real de um cliente.
                  </p>
                  <div className="mt-5 pt-4 border-t border-[#D8CFC0]">
                    <p className="font-sans text-xs sm:text-sm text-[#62727B]">
                      Nome do cliente · Empresa (após envio e autorização)
                    </p>
                  </div>
                </div>
              ) : (
                <article
                  key={activeReview.id}
                  data-testid="approved-reviews-list"
                  onTouchStart={handleReviewTouchStart}
                  onTouchEnd={handleReviewTouchEnd}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div
                      className="flex items-center gap-1"
                      aria-label={`Avaliação ${activeReview.rating} de 5 estrelas`}
                    >
                      {STAR_VALUES.map((star) => (
                        <Star
                          key={star}
                          className={`w-4 h-4 ${
                            star <= activeReview.rating
                              ? 'fill-[#A6814C] text-[#A6814C]'
                              : 'text-[#CBBFA8]'
                          }`}
                          aria-hidden="true"
                        />
                      ))}
                    </div>

                    {activeReview.eventReference && (
                      <span className="font-sans text-xs font-medium text-[#12486B]">
                        {activeReview.eventReference}
                      </span>
                    )}
                  </div>

                  <p className="mt-3.5 md:mt-4 font-sans text-[0.95rem] md:text-[1.0625rem] font-normal text-[#16252C] leading-[1.65] max-w-[68ch]">
                    “{activeReview.comment}”
                  </p>

                  {activeReview.photoUrls && activeReview.photoUrls.length > 0 && (
                    <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-3 max-w-lg">
                      {activeReview.photoUrls.map((photoSrc, photoIdx) => (
                        <button
                          key={`${activeReview.id}-photo-${photoIdx}`}
                          type="button"
                          onClick={() =>
                            setLightboxPhoto({
                              src: photoSrc,
                              alt: `Foto ${photoIdx + 1} do evento avaliado por ${activeReview.clientName}`,
                            })
                          }
                          aria-label={`Ampliar foto ${photoIdx + 1} de ${activeReview.clientName}`}
                          className="group rounded-lg overflow-hidden border border-[#D8CFC0] bg-[#E8E2D7] aspect-[4/3] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#12486B]"
                        >
                          <img
                            src={photoSrc}
                            alt={`Foto ${photoIdx + 1} do evento de ${activeReview.clientName}`}
                            loading="lazy"
                            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                          />
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="mt-5 pt-4 border-t border-[#D8CFC0] flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-col md:flex-row md:flex-wrap md:items-baseline gap-x-2 gap-y-0.5">
                      <span className="font-sans text-sm font-semibold text-[#0B2E3C]">
                        {activeReview.clientName}
                      </span>
                      {activeReview.company && (
                        <>
                          <span aria-hidden="true" className="hidden md:inline text-[#B4343C]">
                            ·
                          </span>
                          <span className="font-sans text-[0.8125rem] md:text-sm text-[#465760]">
                            {activeReview.company}
                          </span>
                        </>
                      )}
                    </div>

                    {reviews.length > 1 && (
                      <div className="flex items-center gap-2">
                        <span className="font-sans text-xs font-medium text-[#465760] tabular-nums mr-1">
                          {String(safeIndex + 1).padStart(2, '0')} /{' '}
                          {String(reviews.length).padStart(2, '0')}
                        </span>
                        <button
                          type="button"
                          onClick={handlePrevReview}
                          aria-label="Ver avaliação anterior"
                          className="w-10 h-10 md:w-8 md:h-8 rounded-lg border border-[#CFC5B4] text-[#0B2E3C] inline-flex items-center justify-center hover:bg-[#0B2E3C] hover:text-white hover:border-[#0B2E3C] transition-colors cursor-pointer"
                        >
                          <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={handleNextReview}
                          aria-label="Ver próxima avaliação"
                          className="w-10 h-10 md:w-8 md:h-8 rounded-lg border border-[#CFC5B4] text-[#0B2E3C] inline-flex items-center justify-center hover:bg-[#0B2E3C] hover:text-white hover:border-[#0B2E3C] transition-colors cursor-pointer"
                        >
                          <ChevronRight className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              )}
            </div>

            {/* Bottom centered CTA */}
            <div className="mt-6 md:mt-7 flex justify-center">
              <button
                type="button"
                onClick={openReviewModal}
                className="w-full sm:w-auto min-h-[46px] md:min-h-0 inline-flex items-center justify-center gap-2.5 px-5 py-2.5 rounded-lg text-sm font-semibold text-[#FAF8F4] hover:text-white hover:bg-white/10 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FAF8F4]"
              >
                <span>Deixe sua avaliação</span>
                <span className="w-5 h-5 rounded bg-[#12486B] inline-flex items-center justify-center">
                  <ArrowUpRight className="w-3.5 h-3.5 text-white" strokeWidth={2} aria-hidden="true" />
                </span>
              </button>
            </div>
          </div>
        </Reveal>
      </div>

      {/* Review Submission Modal */}
      {formOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="review-modal-title"
          onClick={() => setFormOpen(false)}
          className="fixed inset-0 z-50 bg-[#07202A]/75 backdrop-blur-xs flex items-end md:items-center justify-center p-0 md:p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg rounded-t-2xl md:rounded-2xl bg-[#FAF8F4] text-[#16252C] border border-[#DDD5C7] shadow-2xl px-5 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] md:p-8 my-0 md:my-8 max-h-[92dvh] md:max-h-[90vh] overflow-y-auto"
          >
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              aria-label="Fechar formulário de avaliação"
              className="absolute top-3.5 right-3.5 md:top-4 md:right-4 w-10 h-10 md:w-9 md:h-9 rounded-lg text-[#465760] hover:bg-[#EFEADF] hover:text-[#0B2E3C] inline-flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>

            <h3
              id="review-modal-title"
              className="font-display text-[1.375rem] md:text-2xl font-semibold text-[#0B2E3C] pr-10"
            >
              Deixe sua avaliação
            </h3>
            <p className="mt-1.5 font-sans text-xs text-[#465760] leading-[1.6]">
              As avaliações passam por validação e autorização antes de serem publicadas na página.
            </p>

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
              {/* Honeypot anti-spam field */}
              <div className="sr-only" aria-hidden="true">
                <label htmlFor="review-website">Website</label>
                <input
                  id="review-website"
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </div>

              {errors.form && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800"
                >
                  {errors.form}
                </div>
              )}

              {submitError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800"
                >
                  {submitError}
                </div>
              )}

              {submittedSuccess && (
                <div
                  role="status"
                  data-testid="review-submit-success"
                  className="rounded-lg border border-[#12486B]/30 bg-[#EBF2F6] px-4 py-4 flex items-start gap-3 text-sm text-[#0B2E3C]"
                >
                  <CheckCircle2
                    className="w-5 h-5 text-[#12486B] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>
                    Obrigada por compartilhar sua experiência! Sua avaliação foi recebida e será publicada após aprovação.
                  </span>
                </div>
              )}

              <div>
                <label
                  htmlFor="review-client-name"
                  className="block font-sans text-sm font-medium text-[#0B2E3C]"
                >
                  Nome do cliente <span className="text-[#B4343C]">*</span>
                </label>
                <input
                  id="review-client-name"
                  name="clientName"
                  type="text"
                  required
                  maxLength={REVIEW_LIMITS.CLIENT_NAME_MAX}
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Seu nome completo"
                  className="mt-1.5 w-full rounded-lg border border-[#CFC5B4] bg-white px-4 py-3 md:py-2.5 font-sans text-base md:text-sm text-[#16252C] placeholder:text-[#7E8E97] focus:border-[#12486B] focus:ring-2 focus:ring-[#12486B]/20 focus:outline-none"
                />
                {errors.clientName && (
                  <p className="mt-1 text-xs text-[#B4343C]">{errors.clientName}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="review-company"
                  className="block font-sans text-sm font-medium text-[#0B2E3C]"
                >
                  Empresa <span className="text-xs font-normal text-[#62727B]">(opcional)</span>
                </label>
                <input
                  id="review-company"
                  name="company"
                  type="text"
                  maxLength={REVIEW_LIMITS.COMPANY_MAX}
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Nome da empresa ou organização"
                  className="mt-1.5 w-full rounded-lg border border-[#CFC5B4] bg-white px-4 py-3 md:py-2.5 font-sans text-base md:text-sm text-[#16252C] placeholder:text-[#7E8E97] focus:border-[#12486B] focus:ring-2 focus:ring-[#12486B]/20 focus:outline-none"
                />
                {errors.company && (
                  <p className="mt-1 text-xs text-[#B4343C]">{errors.company}</p>
                )}
              </div>

              <div>
                <span className="block font-sans text-sm font-medium text-[#0B2E3C]">
                  Nota de atendimento <span className="text-[#B4343C]">*</span>
                </span>
                <div
                  role="radiogroup"
                  aria-label="Nota de 1 a 5 estrelas"
                  className="mt-2 flex items-center gap-1.5"
                >
                  {STAR_VALUES.map((star) => {
                    const active = star <= (hoveredRating || rating);
                    return (
                      <button
                        key={star}
                        type="button"
                        role="radio"
                        aria-checked={rating === star}
                        aria-label={`${star} ${star === 1 ? 'estrela' : 'estrelas'}`}
                        onMouseEnter={() => setHoveredRating(star)}
                        onMouseLeave={() => setHoveredRating(0)}
                        onClick={() => setRating(star)}
                        className="w-11 h-11 md:w-10 md:h-10 rounded-lg border border-[#CFC5B4] bg-white inline-flex items-center justify-center hover:border-[#12486B] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#12486B]"
                      >
                        <Star
                          className={`w-5 h-5 transition-colors ${
                            active
                              ? 'fill-[#A6814C] text-[#A6814C]'
                              : 'text-[#CBBFA8]'
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    );
                  })}
                  {rating > 0 && (
                    <span className="ml-2 font-sans text-xs font-medium text-[#465760] tabular-nums">
                      {rating}/5
                    </span>
                  )}
                </div>
                {errors.rating && (
                  <p className="mt-1 text-xs text-[#B4343C]">{errors.rating}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="review-comment"
                  className="block font-sans text-sm font-medium text-[#0B2E3C]"
                >
                  Comentário sobre a experiência <span className="text-[#B4343C]">*</span>
                </label>
                <textarea
                  id="review-comment"
                  name="comment"
                  required
                  rows={4}
                  maxLength={REVIEW_LIMITS.COMMENT_MAX}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Conte como foi planejar e realizar seu evento conosco"
                  className="mt-1.5 w-full rounded-lg border border-[#CFC5B4] bg-white px-4 py-3 md:py-2.5 font-sans text-base md:text-sm text-[#16252C] placeholder:text-[#7E8E97] focus:border-[#12486B] focus:ring-2 focus:ring-[#12486B]/20 focus:outline-none resize-y"
                />
                {errors.comment && (
                  <p className="mt-1 text-xs text-[#B4343C]">{errors.comment}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="review-event-reference"
                  className="block font-sans text-sm font-medium text-[#0B2E3C]"
                >
                  Data ou identificação do evento{' '}
                  <span className="text-xs font-normal text-[#62727B]">(opcional)</span>
                </label>
                <input
                  id="review-event-reference"
                  name="eventReference"
                  type="text"
                  maxLength={REVIEW_LIMITS.EVENT_REF_MAX}
                  value={eventReference}
                  onChange={(e) => setEventReference(e.target.value)}
                  placeholder="Ex.: Convenção Anual · Outubro"
                  className="mt-1.5 w-full rounded-lg border border-[#CFC5B4] bg-white px-4 py-3 md:py-2.5 font-sans text-base md:text-sm text-[#16252C] placeholder:text-[#7E8E97] focus:border-[#12486B] focus:ring-2 focus:ring-[#12486B]/20 focus:outline-none"
                />
                {errors.eventReference && (
                  <p className="mt-1 text-xs text-[#B4343C]">{errors.eventReference}</p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="block font-sans text-sm font-medium text-[#0B2E3C]">
                    Fotos do evento{' '}
                    <span className="text-xs font-normal text-[#62727B]">
                      (opcional · até {MEDIA_LIMITS.REVIEW_MAX_PHOTOS} fotos)
                    </span>
                  </span>
                  <span className="font-sans text-xs font-medium text-[#12486B] tabular-nums">
                    {photoUrls.length}/{MEDIA_LIMITS.REVIEW_MAX_PHOTOS}
                  </span>
                </div>

                <input
                  ref={fileInputRef}
                  id="review-photos-input"
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={
                    processingPhotos ||
                    photoUrls.length >= MEDIA_LIMITS.REVIEW_MAX_PHOTOS
                  }
                  onChange={handlePhotoFilesSelected}
                  className="sr-only"
                />
                <input
                  ref={replaceFileInputRef}
                  type="file"
                  accept="image/*"
                  disabled={processingPhotos}
                  onChange={handleReplacePhotoSelected}
                  className="sr-only"
                />

                {photoUrls.length > 0 && (
                  <div className="mt-2.5 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {photoUrls.map((src, idx) => (
                      <div
                        key={`draft-review-photo-${idx}`}
                        className="rounded-lg overflow-hidden border border-[#CFC5B4] bg-white flex flex-col"
                      >
                        <div className="aspect-[4/3] bg-[#EFEADF]">
                          <img
                            src={src}
                            alt={`Foto ${idx + 1} anexada à avaliação`}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="grid grid-cols-2 divide-x divide-[#E6E0D4] border-t border-[#E6E0D4] bg-[#F8F5EE]">
                          <button
                            type="button"
                            disabled={processingPhotos}
                            onClick={() => triggerReplacePhoto(idx)}
                            aria-label={`Trocar foto ${idx + 1}`}
                            className="py-2.5 md:py-1.5 inline-flex items-center justify-center gap-1 text-[11px] font-medium text-[#0B2E3C] hover:bg-[#EFEADF] cursor-pointer"
                          >
                            <RefreshCw className="w-3 h-3 text-[#12486B]" aria-hidden="true" />
                            Trocar
                          </button>
                          <button
                            type="button"
                            disabled={processingPhotos}
                            onClick={() => removeAttachedPhoto(idx)}
                            aria-label={`Remover foto ${idx + 1}`}
                            className="py-2.5 md:py-1.5 inline-flex items-center justify-center gap-1 text-[11px] font-medium text-[#B4343C] hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" aria-hidden="true" />
                            Excluir
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {photoUrls.length < MEDIA_LIMITS.REVIEW_MAX_PHOTOS && (
                  <label
                    htmlFor="review-photos-input"
                    className={`mt-2 min-h-[48px] md:min-h-0 flex items-center justify-center gap-2 rounded-lg border border-dashed border-[#CFC5B4] bg-white px-4 py-3 font-sans text-xs font-medium text-[#465760] hover:border-[#12486B] hover:text-[#0B2E3C] transition-colors ${
                      processingPhotos ? 'opacity-60 cursor-wait' : 'cursor-pointer'
                    }`}
                  >
                    <Camera className="w-4 h-4 text-[#12486B]" aria-hidden="true" />
                    {processingPhotos
                      ? 'Preparando fotos...'
                      : photoUrls.length === 0
                        ? 'Anexar fotos do evento (até 3 fotos)'
                        : `Adicionar mais fotos (${photoUrls.length}/${MEDIA_LIMITS.REVIEW_MAX_PHOTOS})`}
                  </label>
                )}

                {(photoUploadError || errors.photos) && (
                  <p className="mt-1.5 text-xs text-[#B4343C]">
                    {photoUploadError || errors.photos}
                  </p>
                )}
              </div>

              <div>
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentToPublish}
                    onChange={(e) => setConsentToPublish(e.target.checked)}
                    className="mt-1 w-4 h-4 rounded border-[#CFC5B4] text-[#0B2E3C] focus:ring-[#12486B] shrink-0 cursor-pointer"
                  />
                  <span className="font-sans text-xs text-[#465760] leading-[1.6]">
                    Autorizo a publicação do meu nome e comentário nesta página após aprovação.
                    {onOpenPrivacy && (
                      <>
                        {' '}
                        <button
                          type="button"
                          onClick={onOpenPrivacy}
                          className="text-[#12486B] underline underline-offset-2 hover:text-[#0B2E3C] cursor-pointer"
                        >
                          Aviso de privacidade
                        </button>
                      </>
                    )}
                  </span>
                </label>
                {errors.consentToPublish && (
                  <p className="mt-1 text-xs text-[#B4343C]">{errors.consentToPublish}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting || processingPhotos}
                className="w-full min-h-[48px] md:min-h-0 inline-flex items-center justify-center px-6 py-3 rounded-lg bg-[#0B2E3C] text-[#FAF8F4] font-sans text-sm font-semibold hover:bg-[#12486B] disabled:opacity-60 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#12486B]"
              >
                {submitting ? 'Enviando avaliação...' : 'Enviar minha avaliação'}
              </button>
            </form>
          </div>
        </div>
      )}

      {lightboxPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Visualização ampliada da foto da avaliação"
          onClick={() => setLightboxPhoto(null)}
          className="fixed inset-0 z-50 bg-[#07202A]/90 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-3xl w-full bg-[#0B2E3C] rounded-xl overflow-hidden shadow-2xl border border-white/15"
          >
            <button
              type="button"
              onClick={() => setLightboxPhoto(null)}
              aria-label="Fechar foto ampliada"
              className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-[#07202A]/85 text-white inline-flex items-center justify-center hover:bg-[#12486B] cursor-pointer transition-colors"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
            <img
              src={lightboxPhoto.src}
              alt={lightboxPhoto.alt}
              className="w-full max-h-[80vh] object-contain bg-[#07202A]"
            />
          </div>
        </div>
      )}
    </section>
  );
}
