import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  Check,
  Image as ImageIcon,
  Link2,
  LogOut,
  MapPin,
  Phone,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Star,
  Trash2,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import {
  deleteAdminMedia,
  deleteReviewById,
  deleteSocialPost,
  describeFirestoreSaveError,
  fetchAllReviewsForAdmin,
  moderateReview,
  saveSiteProfile,
  saveSocialPost,
  uploadAdminMedia,
  verifyAdminAccess,
} from '../services/firestoreService';
import {
  HOTEL_PHOTO_ASSETS,
  TAINARA_PORTRAIT_OPTIONS,
} from '../data/hotelShowcase';
import type {
  AdminMediaRecord,
  ReviewRecord,
  ReviewStatus,
  SiteProfileSettings,
  SocialPostRecord,
} from '../types';
import {
  buildMediaToken,
  compressImageFile,
  extractMediaIdFromToken,
  MEDIA_LIMITS,
  resolveMediaSource,
} from '../utils/imageUpload';
import {
  SOCIAL_LIMITS,
  validateSiteProfileInput,
  validateSocialPostInput,
} from '../utils/validation';
import {
  DEFAULT_CLOSING_PORTRAIT,
  DEFAULT_WORK_PHOTO_URLS,
} from '../utils/whatsapp';

interface AdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  socialPosts: SocialPostRecord[];
  siteProfile: SiteProfileSettings;
  adminMedia: AdminMediaRecord[];
  mediaMap: Record<string, string>;
  onDataUpdated: () => Promise<void>;
}

type AdminTab = 'reviews' | 'photos' | 'social' | 'profile';
type ReviewFilter = 'all' | ReviewStatus;
type ProfilePhotoField =
  | 'closingPortraitUrl'
  | 'workPhoto1Url'
  | 'workPhoto2Url'
  | 'workPhoto3Url'
  | 'workPhoto4Url';

const PHOTO_SLOT_LABELS: Record<ProfilePhotoField, string> = {
  closingPortraitUrl: 'Contato ("Vamos conversar?")',
  workPhoto1Url: 'Meu Trabalho · Foto 1',
  workPhoto2Url: 'Meu Trabalho · Foto 2',
  workPhoto3Url: 'Meu Trabalho · Foto 3',
  workPhoto4Url: 'Meu Trabalho · Foto 4',
};

const PHOTO_SLOTS: Array<{
  fieldKey: ProfilePhotoField;
  title: string;
  subtitle: string;
  defaultUrl: string;
}> = [
  {
    fieldKey: 'closingPortraitUrl',
    title: 'Foto da seção "Vamos conversar?"',
    subtitle: 'Aparece no final da página ao lado do botão de WhatsApp.',
    defaultUrl: DEFAULT_CLOSING_PORTRAIT,
  },
  {
    fieldKey: 'workPhoto1Url',
    title: 'Meu Trabalho · Foto 1',
    subtitle: 'Primeira foto da grade na seção Meu Trabalho.',
    defaultUrl: DEFAULT_WORK_PHOTO_URLS[0],
  },
  {
    fieldKey: 'workPhoto2Url',
    title: 'Meu Trabalho · Foto 2',
    subtitle: 'Segunda foto da grade na seção Meu Trabalho.',
    defaultUrl: DEFAULT_WORK_PHOTO_URLS[1],
  },
  {
    fieldKey: 'workPhoto3Url',
    title: 'Meu Trabalho · Foto 3',
    subtitle: 'Terceira foto da grade na seção Meu Trabalho.',
    defaultUrl: DEFAULT_WORK_PHOTO_URLS[2],
  },
  {
    fieldKey: 'workPhoto4Url',
    title: 'Meu Trabalho · Foto 4',
    subtitle: 'Quarta foto da grade na seção Meu Trabalho.',
    defaultUrl: DEFAULT_WORK_PHOTO_URLS[3],
  },
];

export function AdminModal({
  isOpen,
  onClose,
  user,
  socialPosts,
  siteProfile,
  adminMedia,
  mediaMap,
  onDataUpdated,
}: AdminModalProps) {
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>('reviews');

  // Reviews state
  const [allReviews, setAllReviews] = useState<ReviewRecord[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('pending');
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [reviewActionError, setReviewActionError] = useState<string | null>(null);
  const [previewLightboxSrc, setPreviewLightboxSrc] = useState<string | null>(null);

  // Optimistic local media cache while parent reloads
  const [localMediaMap, setLocalMediaMap] = useState<Record<string, string>>({});
  const [uploadingTarget, setUploadingTarget] = useState<string | null>(null);
  const [deletingMediaId, setDeletingMediaId] = useState<string | null>(null);

  // Photos Tab state (visual slot picker + library)
  const [photoPickerSlot, setPhotoPickerSlot] = useState<ProfilePhotoField | null>(null);
  const [showLinkInputSlot, setShowLinkInputSlot] = useState<ProfilePhotoField | null>(null);
  const [slotLinkDraft, setSlotLinkDraft] = useState('');
  const [photoStatusMsg, setPhotoStatusMsg] = useState<string | null>(null);
  const [photoErrorMsg, setPhotoErrorMsg] = useState<string | null>(null);
  const slotFileInputRef = useRef<HTMLInputElement | null>(null);
  const pendingUploadSlotRef = useRef<ProfilePhotoField | null>(null);

  // Social post editor state
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [postImageUrl, setPostImageUrl] = useState<string>(HOTEL_PHOTO_ASSETS[0].imageUrl);
  const [showSocialUrlInput, setShowSocialUrlInput] = useState(false);
  const [postCaption, setPostCaption] = useState('');
  const [postUrl, setPostUrl] = useState('https://www.instagram.com/eventostainnara/');
  const [postOrder, setPostOrder] = useState<number>(0);
  const [socialErrors, setSocialErrors] = useState<Record<string, string>>({});
  const [savingPost, setSavingPost] = useState(false);
  const [socialSuccessMsg, setSocialSuccessMsg] = useState<string | null>(null);

  // Contact & Location Tab state
  const [profileDraft, setProfileDraft] = useState<SiteProfileSettings>(siteProfile);
  const [profileErrors, setProfileErrors] = useState<Record<string, string>>({});
  const [profileSavedMsg, setProfileSavedMsg] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const mergedMediaMap = useMemo(
    () => ({ ...mediaMap, ...localMediaMap }),
    [mediaMap, localMediaMap],
  );

  useEffect(() => {
    if (isOpen) {
      setProfileDraft(siteProfile);
      setProfileErrors({});
      setProfileSavedMsg(null);
      setPhotoStatusMsg(null);
      setPhotoErrorMsg(null);
      setPhotoPickerSlot(null);
      setShowLinkInputSlot(null);
      setPreviewLightboxSrc(null);
    }
  }, [isOpen, siteProfile]);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;

    async function check() {
      if (!user) {
        setIsAdmin(false);
        setAllReviews([]);
        return;
      }
      setCheckingAdmin(true);
      setAuthError(null);
      try {
        const ok = await verifyAdminAccess(user);
        if (!cancelled) {
          setIsAdmin(ok);
          if (ok) {
            setReviewsLoading(true);
            const items = await fetchAllReviewsForAdmin();
            if (!cancelled) setAllReviews(items);
          }
        }
      } catch {
        if (!cancelled) {
          setIsAdmin(false);
          setAuthError('Não foi possível validar o acesso administrativo.');
        }
      } finally {
        if (!cancelled) {
          setCheckingAdmin(false);
          setReviewsLoading(false);
        }
      }
    }

    void check();
    return () => {
      cancelled = true;
    };
  }, [isOpen, user]);

  if (!isOpen) return null;

  function resolvePhotoPreview(rawValue: string, fallback: string): string {
    const resolved = resolveMediaSource(rawValue, mergedMediaMap);
    return resolved || fallback;
  }

  function findSlotsUsingToken(token: string): string[] {
    return PHOTO_SLOTS.filter((slot) => siteProfile[slot.fieldKey].trim() === token).map(
      (slot) => PHOTO_SLOT_LABELS[slot.fieldKey],
    );
  }

  async function handleGoogleLogin() {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch {
      setAuthError('O login com o Google foi cancelado ou bloqueado pelo navegador.');
    }
  }

  async function handleLogout() {
    await signOut(auth);
    setIsAdmin(false);
    setAllReviews([]);
  }

  async function handleModerate(reviewId: string, status: ReviewStatus) {
    if (!user) return;
    setActionBusyId(reviewId);
    setReviewActionError(null);
    try {
      await moderateReview(reviewId, status, user.uid);
      const updated = await fetchAllReviewsForAdmin();
      setAllReviews(updated);
      await onDataUpdated();
    } catch (err) {
      setReviewActionError(describeFirestoreSaveError(err));
    } finally {
      setActionBusyId(null);
    }
  }

  async function handleDeleteReview(reviewId: string) {
    setActionBusyId(reviewId);
    setReviewActionError(null);
    try {
      await deleteReviewById(reviewId);
      const updated = await fetchAllReviewsForAdmin();
      setAllReviews(updated);
      await onDataUpdated();
    } catch (err) {
      setReviewActionError(describeFirestoreSaveError(err));
    } finally {
      setActionBusyId(null);
    }
  }

  async function publishPhotoFieldUpdate(
    updates: Partial<Record<ProfilePhotoField, string>>,
    successMessage: string,
  ): Promise<boolean> {
    if (!user) return false;
    setPhotoErrorMsg(null);
    setPhotoStatusMsg(null);

    const candidate: SiteProfileSettings = {
      ...siteProfile,
      ...updates,
    };
    const validation = validateSiteProfileInput(candidate);
    if (!validation.valid) {
      const firstErr = Object.values(validation.errors)[0];
      setPhotoErrorMsg(
        firstErr || 'Não foi possível validar a fotografia selecionada.',
      );
      return false;
    }

    setSavingProfile(true);
    try {
      await saveSiteProfile(validation.sanitized, user.uid);
      setProfileDraft((prev) => ({
        ...prev,
        ...updates,
      }));
      await onDataUpdated();
      setPhotoStatusMsg(successMessage);
      return true;
    } catch (err) {
      setPhotoErrorMsg(describeFirestoreSaveError(err));
      return false;
    } finally {
      setSavingProfile(false);
    }
  }

  function triggerUploadForSlot(fieldKey: ProfilePhotoField) {
    pendingUploadSlotRef.current = fieldKey;
    slotFileInputRef.current?.click();
  }

  async function handleSingleSlotFilePicked(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    const fieldKey = pendingUploadSlotRef.current;
    pendingUploadSlotRef.current = null;
    if (!file || !fieldKey || !user) return;

    setPhotoErrorMsg(null);
    setPhotoStatusMsg(null);
    setUploadingTarget(fieldKey);
    try {
      const compressed = await compressImageFile(file, {
        maxDimension: 1080,
        maxChars: MEDIA_LIMITS.ADMIN_MEDIA_MAX_CHARS,
      });
      const created = await uploadAdminMedia(compressed, user.uid);
      setLocalMediaMap((prev) => ({ ...prev, [created.id]: created.dataUrl }));
      const token = buildMediaToken(created.id);
      const published = await publishPhotoFieldUpdate(
        { [fieldKey]: token },
        `Nova foto publicada em "${PHOTO_SLOT_LABELS[fieldKey]}"!`,
      );
      if (published) {
        setPhotoPickerSlot(null);
      }
    } catch (err) {
      setPhotoErrorMsg(
        err instanceof Error
          ? err.message
          : 'Não foi possível processar a imagem selecionada.',
      );
    } finally {
      setUploadingTarget(null);
    }
  }

  async function handleBulkLibraryUpload(event: ChangeEvent<HTMLInputElement>) {
    const files = event.target.files;
    event.target.value = '';
    if (!files || files.length === 0 || !user) return;

    setPhotoErrorMsg(null);
    setPhotoStatusMsg(null);
    setUploadingTarget('library');
    try {
      let addedCount = 0;
      for (const file of Array.from(files).slice(0, 6)) {
        const compressed = await compressImageFile(file, {
          maxDimension: 1080,
          maxChars: MEDIA_LIMITS.ADMIN_MEDIA_MAX_CHARS,
        });
        const created = await uploadAdminMedia(compressed, user.uid);
        setLocalMediaMap((prev) => ({ ...prev, [created.id]: created.dataUrl }));
        addedCount += 1;
      }
      await onDataUpdated();
      setPhotoStatusMsg(
        addedCount === 1
          ? '1 nova foto adicionada às suas fotos! Escolha abaixo onde deseja usá-la.'
          : `${addedCount} novas fotos adicionadas! Escolha abaixo onde deseja usá-las.`,
      );
    } catch (err) {
      setPhotoErrorMsg(
        err instanceof Error
          ? err.message
          : 'Não foi possível enviar uma das fotografias.',
      );
    } finally {
      setUploadingTarget(null);
    }
  }

  async function handleDeleteUploadedMedia(
    mediaId: string,
    explicitClearField?: ProfilePhotoField,
  ) {
    if (!user) return;
    setDeletingMediaId(mediaId);
    setPhotoErrorMsg(null);
    setPhotoStatusMsg(null);
    setSocialErrors({});

    try {
      await deleteAdminMedia(mediaId);
      const token = buildMediaToken(mediaId);

      // Clear any photo slots in siteProfile pointing to the deleted media
      const nextProfile: SiteProfileSettings = { ...siteProfile };
      let profileChanged = false;
      for (const slot of PHOTO_SLOTS) {
        if (
          nextProfile[slot.fieldKey].trim() === token ||
          slot.fieldKey === explicitClearField
        ) {
          nextProfile[slot.fieldKey] = '';
          profileChanged = true;
        }
      }

      if (profileChanged) {
        const validated = validateSiteProfileInput(nextProfile);
        if (validated.valid) {
          await saveSiteProfile(validated.sanitized, user.uid);
          setProfileDraft(validated.sanitized);
        }
      }

      // Also fallback any Instagram showcase post using the deleted image
      const affectedPosts = socialPosts.filter(
        (post) => post.imageUrl.trim() === token,
      );
      for (const post of affectedPosts) {
        await saveSocialPost(post.id, {
          imageUrl: HOTEL_PHOTO_ASSETS[0].imageUrl,
          caption: post.caption,
          postUrl: post.postUrl,
          displayOrder: post.displayOrder,
        });
      }

      if (postImageUrl.trim() === token) {
        setPostImageUrl(HOTEL_PHOTO_ASSETS[0].imageUrl);
      }

      await onDataUpdated();
      setPhotoStatusMsg('Foto excluída e página atualizada.');
    } catch (err) {
      const msg = describeFirestoreSaveError(err);
      setPhotoErrorMsg(msg);
      setSocialErrors({ form: msg });
    } finally {
      setDeletingMediaId(null);
    }
  }

  async function handleRemoveOrResetSlot(fieldKey: ProfilePhotoField) {
    const rawValue = siteProfile[fieldKey].trim();
    if (!rawValue) return;
    const mediaId = extractMediaIdFromToken(rawValue);
    if (mediaId) {
      const alsoUsedElsewhere = PHOTO_SLOTS.some(
        (slot) =>
          slot.fieldKey !== fieldKey && siteProfile[slot.fieldKey].trim() === rawValue,
      );
      if (!alsoUsedElsewhere) {
        await handleDeleteUploadedMedia(mediaId, fieldKey);
        return;
      }
    }

    await publishPhotoFieldUpdate(
      { [fieldKey]: '' },
      `Foto de "${PHOTO_SLOT_LABELS[fieldKey]}" voltou para a imagem padrão.`,
    );
  }

  function startEditPost(post: SocialPostRecord) {
    setEditingPostId(post.id);
    setPostImageUrl(post.imageUrl);
    setShowSocialUrlInput(
      !post.imageUrl.startsWith('media:') && !post.imageUrl.startsWith('/assets/'),
    );
    setPostCaption(post.caption);
    setPostUrl(post.postUrl);
    setPostOrder(post.displayOrder);
    setSocialErrors({});
    setSocialSuccessMsg(null);
  }

  function resetPostForm() {
    setEditingPostId(null);
    setPostImageUrl(HOTEL_PHOTO_ASSETS[0].imageUrl);
    setShowSocialUrlInput(false);
    setPostCaption('');
    setPostUrl('https://www.instagram.com/eventostainnara/');
    setPostOrder(socialPosts.length);
    setSocialErrors({});
  }

  async function handleSocialPhotoUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !user) return;

    setSocialErrors({});
    setSocialSuccessMsg(null);
    setUploadingTarget('social');
    try {
      const compressed = await compressImageFile(file, {
        maxDimension: 1080,
        maxChars: MEDIA_LIMITS.ADMIN_MEDIA_MAX_CHARS,
      });
      const created = await uploadAdminMedia(compressed, user.uid);
      setLocalMediaMap((prev) => ({ ...prev, [created.id]: created.dataUrl }));
      setPostImageUrl(buildMediaToken(created.id));
      await onDataUpdated();
      setSocialSuccessMsg(
        'Nova foto anexada! Escreva a legenda abaixo e clique em "Publicar cartão".',
      );
    } catch (err) {
      setSocialErrors({
        imageUrl:
          err instanceof Error
            ? err.message
            : 'Não foi possível preparar a fotografia.',
      });
    } finally {
      setUploadingTarget(null);
    }
  }

  async function handleSavePost(e: FormEvent) {
    e.preventDefault();
    setSocialSuccessMsg(null);
    const validation = validateSocialPostInput({
      imageUrl: postImageUrl,
      caption: postCaption,
      postUrl,
      displayOrder: postOrder,
    });
    if (!validation.valid) {
      setSocialErrors(validation.errors);
      return;
    }

    setSocialErrors({});
    setSavingPost(true);
    try {
      await saveSocialPost(editingPostId, validation.sanitized);
      resetPostForm();
      await onDataUpdated();
      setSocialSuccessMsg('Cartão publicado na vitrine com sucesso.');
    } catch (err) {
      setSocialErrors({ form: describeFirestoreSaveError(err) });
    } finally {
      setSavingPost(false);
    }
  }

  async function handleDeletePost(postId: string) {
    setActionBusyId(postId);
    try {
      await deleteSocialPost(postId);
      if (editingPostId === postId) resetPostForm();
      await onDataUpdated();
    } finally {
      setActionBusyId(null);
    }
  }

  async function handleSaveProfileContacts(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    setProfileErrors({});
    setProfileSavedMsg(null);

    const candidate: SiteProfileSettings = {
      ...siteProfile,
      contactEmail: profileDraft.contactEmail,
      whatsappPhone: profileDraft.whatsappPhone,
      instagramHandle: profileDraft.instagramHandle,
      instagramUrl: profileDraft.instagramUrl,
      locationAddress: profileDraft.locationAddress,
      locationUrl: profileDraft.locationUrl,
    };

    const validation = validateSiteProfileInput(candidate);
    if (!validation.valid) {
      setProfileErrors({
        ...validation.errors,
        form: 'Revise os campos destacados acima antes de salvar.',
      });
      return;
    }

    setSavingProfile(true);
    try {
      setProfileDraft(validation.sanitized);
      await saveSiteProfile(validation.sanitized, user.uid);
      await onDataUpdated();
      setProfileSavedMsg('Dados de contato e localização atualizados na página!');
    } catch (err) {
      setProfileErrors({
        form: describeFirestoreSaveError(err),
      });
    } finally {
      setSavingProfile(false);
    }
  }

  const filteredReviews = allReviews.filter((item) =>
    reviewFilter === 'all' ? true : item.status === reviewFilter,
  );

  const pendingCount = allReviews.filter((r) => r.status === 'pending').length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-modal-title"
      className="fixed inset-0 z-50 bg-[#071728]/75 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-white text-[#0B2239] rounded-2xl border border-[#0B2239]/15 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        <div className="px-6 py-4 bg-[#0B2239] text-white flex items-center justify-between gap-4">
          <div>
            <h2 id="admin-modal-title" className="font-serif text-2xl font-semibold">
              Painel Administrativo
            </h2>
            <p className="text-xs text-white/75">
              Avaliações, fotografias da página e dados de contato
            </p>
          </div>
          <div className="flex items-center gap-3">
            {user && (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/20 text-xs text-white/90 hover:bg-white/10 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                Sair
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar painel administrativo"
              className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-white/80 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto flex-1 bg-[#FAF8F4]">
          {!user ? (
            <div className="max-w-md mx-auto bg-white rounded-2xl border border-[#0B2239]/10 p-8 text-center">
              <h3 className="font-serif text-2xl font-semibold text-[#0B2239]">
                Acesso restrito
              </h3>
              <p className="mt-2.5 text-sm text-[#3E4E5E] leading-relaxed">
                Entre com sua conta Google autorizada para aprovar avaliações de clientes, gerenciar os cartões do Instagram e atualizar suas fotografias.
              </p>
              {authError && (
                <p className="mt-4 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
                  {authError}
                </p>
              )}
              <button
                type="button"
                onClick={handleGoogleLogin}
                className="mt-6 w-full inline-flex items-center justify-center px-5 py-3 rounded-lg bg-[#0B2239] text-white text-sm font-semibold hover:bg-[#13314E] transition-colors cursor-pointer"
              >
                Entrar com Google
              </button>
            </div>
          ) : checkingAdmin ? (
            <div className="py-12 text-center text-sm text-[#3E4E5E]">
              Verificando permissões de acesso...
            </div>
          ) : !isAdmin ? (
            <div className="max-w-md mx-auto bg-white rounded-2xl border border-[#0B2239]/10 p-8 text-center">
              <ShieldAlert className="w-8 h-8 text-red-700 mx-auto" aria-hidden="true" />
              <h3 className="mt-3 font-serif text-2xl font-semibold text-[#0B2239]">
                Conta sem permissão administrativa
              </h3>
              <p className="mt-2 text-sm text-[#3E4E5E]">
                A conta conectada ({user.email}) não possui autorização para administrar esta página.
              </p>
              <button
                type="button"
                onClick={handleLogout}
                className="mt-6 inline-flex items-center justify-center px-5 py-2.5 rounded-lg border border-[#0B2239]/20 text-sm font-medium text-[#0B2239] hover:bg-[#FAF8F4] cursor-pointer"
              >
                Trocar de conta
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Clean 4-Tab Navigation */}
              <div className="flex flex-wrap items-center gap-2 border-b border-[#0B2239]/12 pb-4">
                <button
                  type="button"
                  onClick={() => setActiveTab('reviews')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                    activeTab === 'reviews'
                      ? 'bg-[#0B2239] text-white'
                      : 'bg-white text-[#0B2239] border border-[#0B2239]/15 hover:bg-[#F3EFE6]'
                  }`}
                >
                  Avaliações ({pendingCount} pendentes)
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('photos')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                    activeTab === 'photos'
                      ? 'bg-[#0B2239] text-white'
                      : 'bg-white text-[#0B2239] border border-[#0B2239]/15 hover:bg-[#F3EFE6]'
                  }`}
                >
                  Fotos da Página
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('social')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                    activeTab === 'social'
                      ? 'bg-[#0B2239] text-white'
                      : 'bg-white text-[#0B2239] border border-[#0B2239]/15 hover:bg-[#F3EFE6]'
                  }`}
                >
                  Vitrine do Instagram
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('profile')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                    activeTab === 'profile'
                      ? 'bg-[#0B2239] text-white'
                      : 'bg-white text-[#0B2239] border border-[#0B2239]/15 hover:bg-[#F3EFE6]'
                  }`}
                >
                  Contato e Local
                </button>
              </div>

              {/* Tab 1: Review Moderation */}
              {activeTab === 'reviews' && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center gap-2">
                    {(
                      [
                        ['pending', 'Pendentes'],
                        ['approved', 'Aprovadas'],
                        ['rejected', 'Rejeitadas'],
                        ['all', 'Todas'],
                      ] as const
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setReviewFilter(key)}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                          reviewFilter === key
                            ? 'bg-[#9A7D4E] text-white'
                            : 'bg-white text-[#3E4E5E] border border-[#0B2239]/12 hover:text-[#0B2239]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {reviewActionError && (
                    <p
                      role="alert"
                      className="text-xs font-medium text-red-800 bg-red-50 border border-red-200 rounded-lg p-3"
                    >
                      {reviewActionError}
                    </p>
                  )}

                  {reviewsLoading ? (
                    <p className="text-sm text-[#3E4E5E]">Carregando avaliações...</p>
                  ) : filteredReviews.length === 0 ? (
                    <div className="bg-white rounded-xl border border-[#0B2239]/10 p-6 text-sm text-[#3E4E5E]">
                      Nenhuma avaliação encontrada neste filtro.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {filteredReviews.map((review) => (
                        <article
                          key={review.id}
                          className="bg-white rounded-xl border border-[#0B2239]/12 p-5 space-y-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 text-sm">
                              <span className="font-semibold text-[#0B2239]">
                                {review.clientName}
                              </span>
                              {review.company && (
                                <span className="text-[#3E4E5E]">· {review.company}</span>
                              )}
                              {review.eventReference && (
                                <span className="text-[#3E4E5E]">· {review.eventReference}</span>
                              )}
                            </div>

                            <div className="flex items-center gap-2 text-xs text-[#3E4E5E]">
                              <span className="inline-flex items-center gap-1 font-medium text-[#0B2239] tabular-nums">
                                <Star className="w-3.5 h-3.5 fill-[#B69663] text-[#B69663]" aria-hidden="true" />
                                {review.rating}/5
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>
                                {review.status === 'pending'
                                  ? 'Pendente'
                                  : review.status === 'approved'
                                    ? 'Aprovada'
                                    : 'Rejeitada'}
                              </span>
                            </div>
                          </div>

                          <p className="text-sm text-[#0B2239] leading-relaxed">
                            “{review.comment}”
                          </p>

                          {review.photoUrls && review.photoUrls.length > 0 && (
                            <div className="pt-1 space-y-1.5">
                              <p className="text-[11px] font-medium text-[#85693C]">
                                Fotos anexadas pelo cliente ({review.photoUrls.length})
                              </p>
                              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 max-w-md">
                                {review.photoUrls.map((photoSrc, photoIdx) => (
                                  <button
                                    key={`${review.id}-admin-photo-${photoIdx}`}
                                    type="button"
                                    onClick={() => setPreviewLightboxSrc(photoSrc)}
                                    aria-label={`Ampliar foto ${photoIdx + 1} enviada por ${review.clientName}`}
                                    className="rounded-lg overflow-hidden border border-[#0B2239]/15 aspect-[4/3] bg-[#FAF8F4] hover:border-[#C5A572] transition-colors cursor-pointer"
                                  >
                                    <img
                                      src={photoSrc}
                                      alt={`Foto ${photoIdx + 1} do cliente ${review.clientName}`}
                                      className="w-full h-full object-cover"
                                    />
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}

                          <div className="flex flex-wrap items-center gap-2 pt-2">
                            {review.status !== 'approved' && (
                              <button
                                type="button"
                                disabled={actionBusyId === review.id}
                                onClick={() => handleModerate(review.id, 'approved')}
                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0B2239] text-white text-xs font-medium hover:bg-[#13314E] disabled:opacity-50 cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                Aprovar e publicar
                              </button>
                            )}
                            {review.status !== 'rejected' && (
                              <button
                                type="button"
                                disabled={actionBusyId === review.id}
                                onClick={() => handleModerate(review.id, 'rejected')}
                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[#0B2239]/20 text-xs font-medium text-[#0B2239] hover:bg-[#FAF8F4] disabled:opacity-50 cursor-pointer"
                              >
                                <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                                Rejeitar
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={actionBusyId === review.id}
                              onClick={() => handleDeleteReview(review.id)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-red-200 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              Excluir
                            </button>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Tab 2: Dedicated Visual Photos Manager */}
              {activeTab === 'photos' && (
                <div className="space-y-6">
                  <input
                    ref={slotFileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleSingleSlotFilePicked}
                    className="sr-only"
                  />

                  <div className="bg-white rounded-xl border border-[#0B2239]/12 p-5 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h3 className="font-serif text-xl font-medium text-[#0B2239]">
                        Fotos publicadas na página
                      </h3>
                      <p className="mt-1 text-xs text-[#3E4E5E] leading-relaxed">
                        Em qualquer espaço abaixo, clique em <strong>Alterar foto</strong> para enviar do seu PC e publicar na hora, ou clique em <strong>Excluir</strong> para remover.
                      </p>
                    </div>

                    <label
                      htmlFor="bulk-library-upload"
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#C5A572] text-[#0B2239] text-xs font-semibold hover:bg-[#D6B889] transition-colors shrink-0 ${
                        uploadingTarget === 'library'
                          ? 'opacity-60 cursor-wait'
                          : 'cursor-pointer'
                      }`}
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                      {uploadingTarget === 'library'
                        ? 'Enviando fotos...'
                        : 'Adicionar novas fotos (PC)'}
                    </label>
                    <input
                      id="bulk-library-upload"
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={uploadingTarget === 'library'}
                      onChange={handleBulkLibraryUpload}
                      className="sr-only"
                    />
                  </div>

                  {photoErrorMsg && (
                    <p
                      role="alert"
                      className="text-xs font-medium text-red-800 bg-red-50 border border-red-200 rounded-lg p-3"
                    >
                      {photoErrorMsg}
                    </p>
                  )}
                  {photoStatusMsg && (
                    <p
                      role="status"
                      className="text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg p-3"
                    >
                      {photoStatusMsg}
                    </p>
                  )}

                  {/* Uploaded PC Library right up top if user added photos */}
                  {adminMedia.length > 0 && (
                    <div className="bg-white rounded-xl border border-[#0B2239]/12 p-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h4 className="text-sm font-semibold text-[#0B2239]">
                            Minhas fotos enviadas ({adminMedia.length})
                          </h4>
                          <p className="text-xs text-[#3E4E5E]">
                            Exclua as fotos que você não quer mais ou publique em qualquer espaço da página.
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {adminMedia.map((mediaItem) => {
                          const token = buildMediaToken(mediaItem.id);
                          const usedInSlots = findSlotsUsingToken(token);
                          const isBusy = deletingMediaId === mediaItem.id;
                          return (
                            <div
                              key={mediaItem.id}
                              className="rounded-xl border border-[#0B2239]/12 bg-[#FAF8F4] overflow-hidden flex flex-col"
                            >
                              <div className="relative aspect-[4/3] bg-[#0B2239]">
                                <img
                                  src={mediaItem.dataUrl}
                                  alt={mediaItem.label}
                                  className="w-full h-full object-cover object-top"
                                />
                                {usedInSlots.length > 0 && (
                                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-[#0B2239]/90 text-white text-[10px] font-medium">
                                    No ar: {usedInSlots[0]}
                                    {usedInSlots.length > 1
                                      ? ` (+${usedInSlots.length - 1})`
                                      : ''}
                                  </span>
                                )}
                              </div>

                              <div className="p-3 space-y-2.5 flex-1 flex flex-col justify-between">
                                <p className="text-xs font-medium text-[#0B2239] truncate">
                                  {mediaItem.label}
                                </p>

                                <div className="flex flex-wrap items-center gap-1.5">
                                  <select
                                    aria-label={`Publicar "${mediaItem.label}" em um espaço da página`}
                                    defaultValue=""
                                    disabled={savingProfile || isBusy}
                                    onChange={(e) => {
                                      const targetSlot = e.target
                                        .value as ProfilePhotoField | '';
                                      e.target.value = '';
                                      if (!targetSlot) return;
                                      void publishPhotoFieldUpdate(
                                        { [targetSlot]: token },
                                        `Foto publicada em "${PHOTO_SLOT_LABELS[targetSlot]}"!`,
                                      );
                                    }}
                                    className="flex-1 min-w-0 rounded-lg border border-[#0B2239]/20 bg-white px-2 py-1.5 text-[11px] font-medium text-[#0B2239] cursor-pointer"
                                  >
                                    <option value="">Publicar em...</option>
                                    {PHOTO_SLOTS.map((slot) => (
                                      <option key={slot.fieldKey} value={slot.fieldKey}>
                                        {PHOTO_SLOT_LABELS[slot.fieldKey]}
                                      </option>
                                    ))}
                                  </select>

                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => handleDeleteUploadedMedia(mediaItem.id)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 bg-white text-[11px] font-medium text-red-700 hover:bg-red-50 disabled:opacity-50 cursor-pointer shrink-0"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                    {isBusy ? 'Excluindo...' : 'Excluir'}
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* 5 Clear Visual Photo Slots */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {PHOTO_SLOTS.map((slot, index) => {
                      const rawValue = siteProfile[slot.fieldKey].trim();
                      const previewSrc = resolvePhotoPreview(rawValue, slot.defaultUrl);
                      const hasCustomPhoto = rawValue !== '';
                      const isUploadingThis = uploadingTarget === slot.fieldKey;
                      const isPickerOpen = photoPickerSlot === slot.fieldKey;
                      const isLinkOpen = showLinkInputSlot === slot.fieldKey;
                      const galleryChoices = [
                        ...TAINARA_PORTRAIT_OPTIONS,
                        ...HOTEL_PHOTO_ASSETS,
                      ];

                      return (
                        <article
                          key={slot.fieldKey}
                          className={`bg-white rounded-xl border border-[#0B2239]/12 p-4 space-y-3.5 ${
                            index === 0 ? 'md:col-span-2' : ''
                          }`}
                        >
                          <div className="flex flex-col sm:flex-row gap-4 items-start">
                            <div className="w-full sm:w-44 aspect-[4/3] rounded-xl overflow-hidden border border-[#0B2239]/15 bg-[#0B2239] shrink-0 relative">
                              <img
                                src={previewSrc}
                                alt={slot.title}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover object-top"
                              />
                              <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-[#0B2239]/85 text-white text-[10px] font-medium">
                                {hasCustomPhoto ? 'Foto personalizada' : 'Foto padrão'}
                              </span>
                            </div>

                            <div className="flex-1 min-w-0 space-y-3 w-full">
                              <div>
                                <h4 className="text-sm font-semibold text-[#0B2239]">
                                  {slot.title}
                                </h4>
                                <p className="mt-0.5 text-xs text-[#3E4E5E]">
                                  {slot.subtitle}
                                </p>
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  disabled={isUploadingThis || savingProfile}
                                  onClick={() => triggerUploadForSlot(slot.fieldKey)}
                                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0B2239] text-white text-xs font-medium hover:bg-[#13314E] disabled:opacity-50 cursor-pointer"
                                >
                                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                                  {isUploadingThis
                                    ? 'Publicando...'
                                    : 'Alterar foto (PC)'}
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    setPhotoPickerSlot((prev) =>
                                      prev === slot.fieldKey ? null : slot.fieldKey,
                                    )
                                  }
                                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#0B2239]/20 bg-[#FAF8F4] text-xs font-medium text-[#0B2239] hover:border-[#C5A572] cursor-pointer"
                                >
                                  <ImageIcon className="w-3.5 h-3.5 text-[#85693C]" aria-hidden="true" />
                                  {isPickerOpen ? 'Fechar galeria' : 'Escolher da galeria'}
                                </button>

                                {hasCustomPhoto && (
                                  <button
                                    type="button"
                                    disabled={savingProfile || deletingMediaId !== null}
                                    onClick={() => handleRemoveOrResetSlot(slot.fieldKey)}
                                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-red-200 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50 cursor-pointer"
                                  >
                                    {extractMediaIdFromToken(rawValue) ? (
                                      <>
                                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                        Excluir
                                      </>
                                    ) : (
                                      <>
                                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                                        Voltar padrão
                                      </>
                                    )}
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() => {
                                    setShowLinkInputSlot((prev) =>
                                      prev === slot.fieldKey ? null : slot.fieldKey,
                                    );
                                    setSlotLinkDraft(
                                      rawValue.startsWith('https://') ? rawValue : '',
                                    );
                                  }}
                                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#85693C] hover:text-[#0B2239] underline underline-offset-2 cursor-pointer ml-auto"
                                >
                                  <Link2 className="w-3 h-3" aria-hidden="true" />
                                  Usar link
                                </button>
                              </div>
                            </div>
                          </div>

                          {/* Optional collapsible external HTTPS URL bar */}
                          {isLinkOpen && (
                            <div className="pt-3 border-t border-[#0B2239]/10 flex flex-wrap items-center gap-2">
                              <input
                                type="url"
                                value={slotLinkDraft}
                                onChange={(e) => setSlotLinkDraft(e.target.value)}
                                placeholder="https://exemplo.com/minha-foto.jpg"
                                className="flex-1 min-w-[200px] rounded-lg border border-[#0B2239]/20 px-3 py-1.5 text-xs"
                              />
                              <button
                                type="button"
                                disabled={savingProfile || !slotLinkDraft.trim()}
                                onClick={async () => {
                                  const ok = await publishPhotoFieldUpdate(
                                    { [slot.fieldKey]: slotLinkDraft.trim() },
                                    `Link salvo em "${slot.title}"!`,
                                  );
                                  if (ok) setShowLinkInputSlot(null);
                                }}
                                className="px-3 py-1.5 rounded-lg bg-[#0B2239] text-white text-xs font-medium hover:bg-[#13314E] disabled:opacity-50 cursor-pointer"
                              >
                                Publicar link
                              </button>
                            </div>
                          )}

                          {/* Visual Gallery Picker (Uploaded + Default Site Photos) */}
                          {isPickerOpen && (
                            <div className="pt-3 border-t border-[#0B2239]/10 space-y-3">
                              {adminMedia.length > 0 && (
                                <div className="space-y-1.5">
                                  <p className="text-[11px] font-semibold text-[#85693C]">
                                    Suas fotos enviadas do PC (clique para publicar)
                                  </p>
                                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                                    {adminMedia.map((mediaItem) => {
                                      const token = buildMediaToken(mediaItem.id);
                                      const selected = rawValue === token;
                                      return (
                                        <div key={mediaItem.id} className="relative group">
                                          <button
                                            type="button"
                                            disabled={savingProfile}
                                            onClick={async () => {
                                              const ok = await publishPhotoFieldUpdate(
                                                { [slot.fieldKey]: token },
                                                `Foto alterada em "${slot.title}"!`,
                                              );
                                              if (ok) setPhotoPickerSlot(null);
                                            }}
                                            className={`w-full rounded-lg overflow-hidden border text-left cursor-pointer ${
                                              selected
                                                ? 'border-[#C5A572] ring-2 ring-[#C5A572]/60'
                                                : 'border-[#0B2239]/15 hover:border-[#85693C]'
                                            }`}
                                          >
                                            <div className="aspect-[4/3] bg-[#0B2239]">
                                              <img
                                                src={mediaItem.dataUrl}
                                                alt={mediaItem.label}
                                                className="w-full h-full object-cover object-top"
                                              />
                                            </div>
                                          </button>
                                          <button
                                            type="button"
                                            aria-label={`Excluir foto ${mediaItem.label}`}
                                            onClick={() =>
                                              handleDeleteUploadedMedia(mediaItem.id)
                                            }
                                            className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-red-700 text-white inline-flex items-center justify-center shadow cursor-pointer"
                                          >
                                            <X className="w-3 h-3" aria-hidden="true" />
                                          </button>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}

                              <div className="space-y-1.5">
                                <p className="text-[11px] font-semibold text-[#3E4E5E]">
                                  Fotos prontas do site e hotel (clique para publicar)
                                </p>
                                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                                  {galleryChoices.map((option) => {
                                    const selected = previewSrc === option.imageUrl;
                                    return (
                                      <button
                                        key={`${slot.fieldKey}-opt-${option.id}`}
                                        type="button"
                                        disabled={savingProfile}
                                        onClick={async () => {
                                          const ok = await publishPhotoFieldUpdate(
                                            { [slot.fieldKey]: option.imageUrl },
                                            `Foto alterada em "${slot.title}"!`,
                                          );
                                          if (ok) setPhotoPickerSlot(null);
                                        }}
                                        className={`rounded-lg overflow-hidden border text-left cursor-pointer ${
                                          selected
                                            ? 'border-[#C5A572] ring-2 ring-[#C5A572]/60'
                                            : 'border-[#0B2239]/15 hover:border-[#85693C]'
                                        }`}
                                      >
                                        <div className="aspect-[4/3] bg-[#0B2239]">
                                          <img
                                            src={option.imageUrl}
                                            alt={option.label}
                                            className="w-full h-full object-cover object-top"
                                          />
                                        </div>
                                        <p className="px-1.5 py-1 text-[10px] font-medium text-[#0B2239] truncate bg-white">
                                          {option.label}
                                        </p>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Tab 3: Social Showcase Manager */}
              {activeTab === 'social' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <form
                    noValidate
                    onSubmit={handleSavePost}
                    className="lg:col-span-6 bg-white rounded-xl border border-[#0B2239]/12 p-6 space-y-4"
                  >
                    <h3 className="font-serif text-xl font-semibold text-[#0B2239]">
                      {editingPostId ? 'Editar publicação' : 'Nova publicação na vitrine'}
                    </h3>
                    <p className="text-xs text-[#3E4E5E]">
                      Escolha ou anexe uma foto do seu computador, escreva a legenda e clique em <strong>Publicar cartão</strong>.
                    </p>

                    {socialErrors.form && (
                      <p className="text-xs text-red-700">{socialErrors.form}</p>
                    )}
                    {socialSuccessMsg && (
                      <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg p-2.5">
                        {socialSuccessMsg}
                      </p>
                    )}

                    <div className="space-y-3">
                      <div className="flex items-center gap-3">
                        <div className="w-24 aspect-[4/3] rounded-lg overflow-hidden border border-[#0B2239]/15 bg-[#0B2239] shrink-0">
                          <img
                            src={resolvePhotoPreview(
                              postImageUrl,
                              HOTEL_PHOTO_ASSETS[0].imageUrl,
                            )}
                            alt="Pré-visualização do cartão do Instagram"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </div>

                        <div className="space-y-2">
                          <label
                            htmlFor="social-upload-pc"
                            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0B2239] text-white text-xs font-medium hover:bg-[#13314E] transition-colors ${
                              uploadingTarget === 'social'
                                ? 'opacity-60 cursor-wait'
                                : 'cursor-pointer'
                            }`}
                          >
                            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                            {uploadingTarget === 'social'
                              ? 'Anexando...'
                              : 'Alterar / Anexar do PC'}
                          </label>
                          <input
                            id="social-upload-pc"
                            type="file"
                            accept="image/*"
                            disabled={uploadingTarget === 'social'}
                            onChange={handleSocialPhotoUpload}
                            className="sr-only"
                          />
                          <div>
                            <button
                              type="button"
                              onClick={() => setShowSocialUrlInput((prev) => !prev)}
                              className="text-[11px] font-medium text-[#85693C] hover:text-[#0B2239] underline underline-offset-2 cursor-pointer"
                            >
                              {showSocialUrlInput
                                ? 'Ocultar campo de link'
                                : 'Ou colar link HTTPS'}
                            </button>
                          </div>
                        </div>
                      </div>

                      {showSocialUrlInput && (
                        <div>
                          <label
                            htmlFor="social-image-url"
                            className="block text-[11px] font-medium text-[#3E4E5E] mb-1"
                          >
                            Link HTTPS da imagem
                          </label>
                          <input
                            id="social-image-url"
                            type="text"
                            value={postImageUrl}
                            onChange={(e) => setPostImageUrl(e.target.value)}
                            placeholder="https://..."
                            className="w-full rounded-lg border border-[#0B2239]/20 px-3 py-2 text-xs"
                          />
                        </div>
                      )}

                      {socialErrors.imageUrl && (
                        <p className="text-xs text-red-700">{socialErrors.imageUrl}</p>
                      )}

                      {adminMedia.length > 0 && (
                        <div className="space-y-1.5 pt-1">
                          <p className="text-[11px] font-medium text-[#85693C]">
                            Suas fotos enviadas (clique para usar ou no X para excluir)
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {adminMedia.map((mediaItem) => {
                              const token = buildMediaToken(mediaItem.id);
                              const isSelected = postImageUrl.trim() === token;
                              return (
                                <div
                                  key={`social-media-${mediaItem.id}`}
                                  className="relative"
                                >
                                  <button
                                    type="button"
                                    onClick={() => setPostImageUrl(token)}
                                    title={mediaItem.label}
                                    className={`w-14 h-11 rounded-lg overflow-hidden border transition-all cursor-pointer ${
                                      isSelected
                                        ? 'border-[#C5A572] ring-2 ring-[#C5A572]/60'
                                        : 'border-[#0B2239]/20 hover:border-[#85693C]'
                                    }`}
                                  >
                                    <img
                                      src={mediaItem.dataUrl}
                                      alt={mediaItem.label}
                                      className="w-full h-full object-cover"
                                    />
                                  </button>
                                  <button
                                    type="button"
                                    aria-label={`Excluir foto ${mediaItem.label}`}
                                    disabled={deletingMediaId === mediaItem.id}
                                    onClick={() => handleDeleteUploadedMedia(mediaItem.id)}
                                    className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-red-700 text-white inline-flex items-center justify-center shadow cursor-pointer"
                                  >
                                    <X className="w-3 h-3" aria-hidden="true" />
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {HOTEL_PHOTO_ASSETS.map((asset) => (
                          <button
                            key={asset.id}
                            type="button"
                            onClick={() => {
                              setPostImageUrl(asset.imageUrl);
                              if (!postCaption) setPostCaption(asset.defaultCaption);
                            }}
                            className={`px-2 py-1 rounded border text-[11px] cursor-pointer ${
                              postImageUrl === asset.imageUrl
                                ? 'border-[#C5A572] bg-[#FAF8F4] font-semibold text-[#0B2239]'
                                : 'border-[#0B2239]/15 bg-[#FAF8F4] text-[#0B2239] hover:bg-[#F3EFE6]'
                            }`}
                          >
                            {asset.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="social-caption"
                        className="block text-xs font-medium text-[#0B2239]"
                      >
                        Legenda curta
                      </label>
                      <textarea
                        id="social-caption"
                        rows={3}
                        maxLength={SOCIAL_LIMITS.CAPTION_MAX}
                        value={postCaption}
                        onChange={(e) => setPostCaption(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-[#0B2239]/20 px-3 py-2 text-sm"
                      />
                      {socialErrors.caption && (
                        <p className="mt-1 text-xs text-red-700">{socialErrors.caption}</p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="social-post-url"
                        className="block text-xs font-medium text-[#0B2239]"
                      >
                        Link para a publicação original
                      </label>
                      <input
                        id="social-post-url"
                        type="url"
                        value={postUrl}
                        onChange={(e) => setPostUrl(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-[#0B2239]/20 px-3 py-2 text-sm"
                      />
                      {socialErrors.postUrl && (
                        <p className="mt-1 text-xs text-red-700">{socialErrors.postUrl}</p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="social-order"
                        className="block text-xs font-medium text-[#0B2239]"
                      >
                        Ordem (0 a 100)
                      </label>
                      <input
                        id="social-order"
                        type="number"
                        min={0}
                        max={100}
                        value={postOrder}
                        onChange={(e) => setPostOrder(Number(e.target.value))}
                        className="mt-1 w-28 rounded-lg border border-[#0B2239]/20 px-3 py-2 text-sm tabular-nums"
                      />
                      {socialErrors.displayOrder && (
                        <p className="mt-1 text-xs text-red-700">{socialErrors.displayOrder}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-3 pt-1">
                      <button
                        type="submit"
                        disabled={savingPost || uploadingTarget === 'social'}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0B2239] text-white text-xs font-semibold hover:bg-[#13314E] disabled:opacity-50 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                        {savingPost
                          ? 'Publicando...'
                          : editingPostId
                            ? 'Atualizar cartão'
                            : 'Publicar cartão'}
                      </button>
                      {editingPostId && (
                        <button
                          type="button"
                          onClick={resetPostForm}
                          className="px-3 py-2 rounded-lg border border-[#0B2239]/20 text-xs text-[#0B2239] cursor-pointer"
                        >
                          Cancelar edição
                        </button>
                      )}
                    </div>
                  </form>

                  <div className="lg:col-span-6 space-y-3">
                    <h3 className="font-serif text-xl font-semibold text-[#0B2239]">
                      Publicações salvas ({socialPosts.length})
                    </h3>
                    {socialPosts.length === 0 ? (
                      <div className="bg-white rounded-xl border border-[#0B2239]/12 p-5 text-sm text-[#3E4E5E]">
                        Nenhuma publicação personalizada salva ainda. Enquanto isso, a página exibe a seleção padrão de fotografias do hotel. Ao publicar aqui, suas publicações passam a aparecer na vitrine.
                      </div>
                    ) : (
                      socialPosts.map((post) => (
                        <div
                          key={post.id}
                          className="bg-white rounded-xl border border-[#0B2239]/12 p-4 flex items-start gap-4"
                        >
                          <img
                            src={resolvePhotoPreview(
                              post.imageUrl,
                              HOTEL_PHOTO_ASSETS[0].imageUrl,
                            )}
                            alt={post.caption}
                            referrerPolicy="no-referrer"
                            className="w-16 h-16 rounded-lg object-cover shrink-0 bg-[#FAF8F4]"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs text-[#3E4E5E] line-clamp-2">{post.caption}</p>
                            <p className="mt-1 text-[11px] text-[#9A7D4E] truncate">{post.postUrl}</p>
                            <div className="mt-2.5 flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => startEditPost(post)}
                                className="px-2.5 py-1 rounded border border-[#0B2239]/20 text-xs text-[#0B2239] hover:bg-[#FAF8F4] cursor-pointer"
                              >
                                Alterar
                              </button>
                              <button
                                type="button"
                                disabled={actionBusyId === post.id}
                                onClick={() => handleDeletePost(post.id)}
                                className="px-2.5 py-1 rounded border border-red-200 text-xs text-red-700 hover:bg-red-50 cursor-pointer"
                              >
                                Excluir
                              </button>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* Tab 4: Clean Contact & Location */}
              {activeTab === 'profile' && (
                <form
                  noValidate
                  onSubmit={handleSaveProfileContacts}
                  className="bg-white rounded-xl border border-[#0B2239]/12 p-6 max-w-3xl space-y-6"
                >
                  <div>
                    <h3 className="font-serif text-xl font-medium text-[#0B2239]">
                      Contato, Rede Social e Localização
                    </h3>
                    <p className="mt-1 text-xs text-[#3E4E5E] leading-relaxed">
                      Atualize seus dados comerciais exibidos na página e clique em &ldquo;Salvar alterações&rdquo; ao final. Para trocar fotografias, use a aba <strong>Fotos da Página</strong>.
                    </p>
                  </div>

                  {/* Contact & Social */}
                  <div className="space-y-4 pt-3 border-t border-[#0B2239]/10">
                    <div className="flex items-center gap-2">
                      <Phone className="w-4 h-4 text-[#85693C]" aria-hidden="true" />
                      <h4 className="text-sm font-medium text-[#0B2239]">
                        Contato e Rede Social
                      </h4>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="profile-email"
                          className="block text-xs font-medium text-[#0B2239]"
                        >
                          E-mail comercial *
                        </label>
                        <input
                          id="profile-email"
                          type="email"
                          value={profileDraft.contactEmail}
                          onChange={(e) => {
                            setProfileSavedMsg(null);
                            setProfileDraft((prev) => ({
                              ...prev,
                              contactEmail: e.target.value,
                            }));
                          }}
                          placeholder="tainnaralopez@gmail.com"
                          className="mt-1 w-full rounded-lg border border-[#0B2239]/20 px-3 py-2 text-sm"
                        />
                        {profileErrors.contactEmail && (
                          <p className="mt-1 text-xs text-red-700">
                            {profileErrors.contactEmail}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="profile-phone"
                          className="block text-xs font-medium text-[#0B2239]"
                        >
                          Telefone / WhatsApp *
                        </label>
                        <input
                          id="profile-phone"
                          type="text"
                          value={profileDraft.whatsappPhone}
                          onChange={(e) => {
                            setProfileSavedMsg(null);
                            setProfileDraft((prev) => ({
                              ...prev,
                              whatsappPhone: e.target.value,
                            }));
                          }}
                          placeholder="(54) 99260-6743"
                          className="mt-1 w-full rounded-lg border border-[#0B2239]/20 px-3 py-2 text-sm"
                        />
                        {profileErrors.whatsappPhone && (
                          <p className="mt-1 text-xs text-red-700">
                            {profileErrors.whatsappPhone}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="profile-instagram-handle"
                          className="block text-xs font-medium text-[#0B2239]"
                        >
                          Usuário da rede social *
                        </label>
                        <input
                          id="profile-instagram-handle"
                          type="text"
                          value={profileDraft.instagramHandle}
                          onChange={(e) => {
                            setProfileSavedMsg(null);
                            setProfileDraft((prev) => ({
                              ...prev,
                              instagramHandle: e.target.value,
                            }));
                          }}
                          placeholder="@eventostainnara"
                          className="mt-1 w-full rounded-lg border border-[#0B2239]/20 px-3 py-2 text-sm"
                        />
                        {profileErrors.instagramHandle && (
                          <p className="mt-1 text-xs text-red-700">
                            {profileErrors.instagramHandle}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="profile-instagram-url"
                          className="block text-xs font-medium text-[#0B2239]"
                        >
                          Link da rede social *
                        </label>
                        <input
                          id="profile-instagram-url"
                          type="url"
                          value={profileDraft.instagramUrl}
                          onChange={(e) => {
                            setProfileSavedMsg(null);
                            setProfileDraft((prev) => ({
                              ...prev,
                              instagramUrl: e.target.value,
                            }));
                          }}
                          placeholder="https://www.instagram.com/eventostainnara/"
                          className="mt-1 w-full rounded-lg border border-[#0B2239]/20 px-3 py-2 text-sm"
                        />
                        {profileErrors.instagramUrl && (
                          <p className="mt-1 text-xs text-red-700">
                            {profileErrors.instagramUrl}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Location */}
                  <div className="space-y-4 pt-4 border-t border-[#0B2239]/10">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-[#85693C]" aria-hidden="true" />
                      <h4 className="text-sm font-medium text-[#0B2239]">
                        Localização (rodapé)
                      </h4>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="profile-location-address"
                          className="block text-xs font-medium text-[#0B2239]"
                        >
                          Endereço ou local do atendimento
                        </label>
                        <input
                          id="profile-location-address"
                          type="text"
                          value={profileDraft.locationAddress}
                          onChange={(e) => {
                            setProfileSavedMsg(null);
                            setProfileDraft((prev) => ({
                              ...prev,
                              locationAddress: e.target.value,
                            }));
                          }}
                          placeholder="Blue Tree Towers · Caxias do Sul, RS"
                          className="mt-1 w-full rounded-lg border border-[#0B2239]/20 px-3 py-2 text-sm"
                        />
                        {profileErrors.locationAddress && (
                          <p className="mt-1 text-xs text-red-700">
                            {profileErrors.locationAddress}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="profile-location-url"
                          className="block text-xs font-medium text-[#0B2239]"
                        >
                          Link do Google Maps (opcional)
                        </label>
                        <input
                          id="profile-location-url"
                          type="url"
                          value={profileDraft.locationUrl}
                          onChange={(e) => {
                            setProfileSavedMsg(null);
                            setProfileDraft((prev) => ({
                              ...prev,
                              locationUrl: e.target.value,
                            }));
                          }}
                          placeholder="https://maps.google.com/..."
                          className="mt-1 w-full rounded-lg border border-[#0B2239]/20 px-3 py-2 text-sm"
                        />
                        {profileErrors.locationUrl && (
                          <p className="mt-1 text-xs text-red-700">
                            {profileErrors.locationUrl}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Save status & Action Bar */}
                  <div className="pt-4 border-t border-[#0B2239]/10 space-y-3">
                    {profileErrors.form && (
                      <p
                        role="alert"
                        className="text-xs font-medium text-red-800 bg-red-50 border border-red-200 rounded-lg p-3"
                      >
                        {profileErrors.form}
                      </p>
                    )}
                    {profileSavedMsg && (
                      <p
                        role="status"
                        className="text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg p-3"
                      >
                        {profileSavedMsg}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="submit"
                        disabled={savingProfile}
                        className="px-5 py-2.5 rounded-lg bg-[#0B2239] text-white text-xs font-medium hover:bg-[#13314E] disabled:opacity-50 cursor-pointer"
                      >
                        {savingProfile ? 'Salvando...' : 'Salvar alterações'}
                      </button>
                    </div>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Review Photo Lightbox inside Admin */}
      {previewLightboxSrc && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Visualização ampliada da foto"
          onClick={() => setPreviewLightboxSrc(null)}
          className="fixed inset-0 z-[60] bg-[#071728]/85 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-2xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl border border-white/20"
          >
            <button
              type="button"
              onClick={() => setPreviewLightboxSrc(null)}
              aria-label="Fechar ampliação"
              className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-[#0B2239]/85 text-white inline-flex items-center justify-center hover:bg-[#0B2239] cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
            <img
              src={previewLightboxSrc}
              alt="Foto enviada pelo cliente na avaliação"
              className="w-full max-h-[80vh] object-contain bg-[#071728]"
            />
          </div>
        </div>
      )}
    </div>
  );
}
