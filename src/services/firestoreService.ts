import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { auth, db } from '../firebase';
import { DEFAULT_SITE_PROFILE } from '../utils/whatsapp';
import type {
  AdminMediaRecord,
  ReviewRecord,
  ReviewStatus,
  SiteProfileSettings,
  SocialPostFormInput,
  SocialPostRecord,
} from '../types';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const rawMessage = error instanceof Error ? error.message : String(error);
  const errorCode =
    error && typeof error === 'object' && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : '';

  if (import.meta.env.DEV) {
    const errInfo: FirestoreErrorInfo = {
      error: rawMessage,
      authInfo: {
        userId: auth.currentUser?.uid,
        email: auth.currentUser?.email,
        emailVerified: auth.currentUser?.emailVerified,
        isAnonymous: auth.currentUser?.isAnonymous,
        tenantId: auth.currentUser?.tenantId,
        providerInfo:
          auth.currentUser?.providerData?.map((provider) => ({
            providerId: provider.providerId,
            email: provider.email,
          })) || [],
      },
      operationType,
      path,
    };
    console.error('Firestore Error: ', JSON.stringify(errInfo));
  }

  const safePayload = {
    error: errorCode || rawMessage,
    operationType,
  };
  throw new Error(JSON.stringify(safePayload));
}

export function describeFirestoreSaveError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error ?? '');
  let detail = raw;
  try {
    const parsed = JSON.parse(raw) as { error?: string };
    if (parsed && typeof parsed.error === 'string') {
      detail = parsed.error;
    }
  } catch {
    // Plain error message
  }
  const lower = detail.toLowerCase();
  if (lower.includes('permission-denied') || lower.includes('missing or insufficient permissions')) {
    return 'Sem permissão para gravar no servidor. Clique em "Sair" no topo do painel e entre novamente com sua conta Google autorizada.';
  }
  if (lower.includes('unauthenticated')) {
    return 'Sua sessão expirou. Clique em "Sair" e entre novamente com sua conta Google.';
  }
  if (lower.includes('unavailable') || lower.includes('offline') || lower.includes('network')) {
    return 'Sem conexão com o banco de dados no momento. Verifique sua internet e tente novamente.';
  }
  return 'Não foi possível salvar as alterações agora. Verifique sua conexão e tente novamente.';
}

function toMillis(value: unknown): number {
  if (value instanceof Timestamp) {
    return value.toMillis();
  }
  if (value && typeof value === 'object' && 'toMillis' in value && typeof (value as { toMillis: () => number }).toMillis === 'function') {
    return (value as { toMillis: () => number }).toMillis();
  }
  return 0;
}

function generateDocumentId(prefix: string): string {
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${randomPart}`;
}

function extractReviewPhotos(data: Record<string, unknown>): string[] {
  return [data.photo1Url, data.photo2Url, data.photo3Url]
    .filter((v): v is string => typeof v === 'string' && v.length > 0);
}

export async function fetchApprovedReviews(): Promise<ReviewRecord[]> {
  const path = 'reviews';
  try {
    const q = query(
      collection(db, path),
      where('status', '==', 'approved'),
      where('consentToPublish', '==', true),
      limit(50),
    );
    const snapshot = await getDocs(q);
    const items: ReviewRecord[] = snapshot.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        clientName: String(data.clientName ?? ''),
        company: String(data.company ?? ''),
        rating: Number(data.rating ?? 0),
        comment: String(data.comment ?? ''),
        eventReference: String(data.eventReference ?? ''),
        consentToPublish: Boolean(data.consentToPublish),
        status: (data.status as ReviewStatus) ?? 'pending',
        createdAtMs: toMillis(data.createdAt),
        reviewedAtMs: toMillis(data.reviewedAt),
        moderatedBy: data.moderatedBy ? String(data.moderatedBy) : undefined,
        photoUrls: extractReviewPhotos(data),
      };
    });
    return items.sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function submitPublicReview(payload: {
  clientName: string;
  company: string;
  rating: number;
  comment: string;
  eventReference: string;
  consentToPublish: boolean;
  photo1Url: string;
  photo2Url: string;
  photo3Url: string;
}): Promise<string> {
  const reviewId = generateDocumentId('rev');
  const path = `reviews/${reviewId}`;
  try {
    await setDoc(doc(db, 'reviews', reviewId), {
      clientName: payload.clientName,
      company: payload.company,
      rating: payload.rating,
      comment: payload.comment,
      eventReference: payload.eventReference,
      consentToPublish: true,
      status: 'pending',
      createdAt: serverTimestamp(),
      photo1Url: payload.photo1Url,
      photo2Url: payload.photo2Url,
      photo3Url: payload.photo3Url,
    });
    return reviewId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function verifyAdminAccess(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email?.toLowerCase() === 'tainnaralopez@gmail.com') return true;
  const path = `admins/${user.uid}`;
  try {
    const adminDoc = await getDoc(doc(db, 'admins', user.uid));
    return adminDoc.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchAllReviewsForAdmin(): Promise<ReviewRecord[]> {
  const path = 'reviews';
  try {
    const q = query(collection(db, path), limit(100));
    const snapshot = await getDocs(q);
    const items: ReviewRecord[] = snapshot.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        clientName: String(data.clientName ?? ''),
        company: String(data.company ?? ''),
        rating: Number(data.rating ?? 0),
        comment: String(data.comment ?? ''),
        eventReference: String(data.eventReference ?? ''),
        consentToPublish: Boolean(data.consentToPublish),
        status: (data.status as ReviewStatus) ?? 'pending',
        createdAtMs: toMillis(data.createdAt),
        reviewedAtMs: toMillis(data.reviewedAt),
        moderatedBy: data.moderatedBy ? String(data.moderatedBy) : undefined,
        photoUrls: extractReviewPhotos(data),
      };
    });
    return items.sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function moderateReview(
  reviewId: string,
  status: ReviewStatus,
  moderatorUid: string,
): Promise<void> {
  const path = `reviews/${reviewId}`;
  try {
    await updateDoc(doc(db, 'reviews', reviewId), {
      status,
      reviewedAt: serverTimestamp(),
      moderatedBy: moderatorUid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteReviewById(reviewId: string): Promise<void> {
  const path = `reviews/${reviewId}`;
  try {
    await deleteDoc(doc(db, 'reviews', reviewId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchSocialPosts(): Promise<SocialPostRecord[]> {
  const path = 'socialPosts';
  try {
    const q = query(
      collection(db, path),
      orderBy('displayOrder', 'asc'),
      limit(6),
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        imageUrl: String(data.imageUrl ?? ''),
        caption: String(data.caption ?? ''),
        postUrl: String(data.postUrl ?? ''),
        displayOrder: Number(data.displayOrder ?? 0),
        createdAtMs: toMillis(data.createdAt),
        updatedAtMs: toMillis(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveSocialPost(
  existingId: string | null,
  input: SocialPostFormInput,
): Promise<string> {
  const postId = existingId ?? generateDocumentId('post');
  const path = `socialPosts/${postId}`;
  try {
    if (existingId) {
      await updateDoc(doc(db, 'socialPosts', postId), {
        imageUrl: input.imageUrl,
        caption: input.caption,
        postUrl: input.postUrl,
        displayOrder: input.displayOrder,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'socialPosts', postId), {
        imageUrl: input.imageUrl,
        caption: input.caption,
        postUrl: input.postUrl,
        displayOrder: input.displayOrder,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return postId;
  } catch (error) {
    handleFirestoreError(
      error,
      existingId ? OperationType.UPDATE : OperationType.CREATE,
      path,
    );
  }
}

export async function deleteSocialPost(postId: string): Promise<void> {
  const path = `socialPosts/${postId}`;
  try {
    await deleteDoc(doc(db, 'socialPosts', postId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchSiteProfile(): Promise<SiteProfileSettings> {
  const path = 'siteSettings/profile';
  try {
    const snapshot = await getDoc(doc(db, 'siteSettings', 'profile'));
    if (!snapshot.exists()) {
      return { ...DEFAULT_SITE_PROFILE };
    }
    const data = snapshot.data();
    return {
      heroPortraitUrl: String(data.heroPortraitUrl ?? ''),
      closingPortraitUrl: String(data.closingPortraitUrl ?? ''),
      workPhoto1Url: String(data.workPhoto1Url ?? ''),
      workPhoto2Url: String(data.workPhoto2Url ?? ''),
      workPhoto3Url: String(data.workPhoto3Url ?? ''),
      workPhoto4Url: String(data.workPhoto4Url ?? ''),
      contactEmail: String(data.contactEmail || DEFAULT_SITE_PROFILE.contactEmail),
      whatsappPhone: String(data.whatsappPhone || DEFAULT_SITE_PROFILE.whatsappPhone),
      instagramHandle: String(
        data.instagramHandle || DEFAULT_SITE_PROFILE.instagramHandle,
      ),
      instagramUrl: String(data.instagramUrl || DEFAULT_SITE_PROFILE.instagramUrl),
      locationAddress:
        typeof data.locationAddress === 'string'
          ? data.locationAddress
          : DEFAULT_SITE_PROFILE.locationAddress,
      locationUrl: String(data.locationUrl ?? DEFAULT_SITE_PROFILE.locationUrl),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveSiteProfile(
  profile: SiteProfileSettings,
  uid: string,
): Promise<void> {
  const path = 'siteSettings/profile';
  try {
    await setDoc(doc(db, 'siteSettings', 'profile'), {
      heroPortraitUrl: profile.heroPortraitUrl,
      closingPortraitUrl: profile.closingPortraitUrl,
      workPhoto1Url: profile.workPhoto1Url,
      workPhoto2Url: profile.workPhoto2Url,
      workPhoto3Url: profile.workPhoto3Url,
      workPhoto4Url: profile.workPhoto4Url,
      contactEmail: profile.contactEmail,
      whatsappPhone: profile.whatsappPhone,
      instagramHandle: profile.instagramHandle,
      instagramUrl: profile.instagramUrl,
      locationAddress: profile.locationAddress,
      locationUrl: profile.locationUrl,
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchAdminMedia(): Promise<AdminMediaRecord[]> {
  const path = 'adminMedia';
  try {
    const q = query(
      collection(db, path),
      orderBy('createdAt', 'desc'),
      limit(30),
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        label: String(data.label ?? 'Fotografia'),
        dataUrl: String(data.dataUrl ?? ''),
        createdAtMs: toMillis(data.createdAt),
        createdBy: String(data.createdBy ?? ''),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function uploadAdminMedia(
  input: { label: string; dataUrl: string },
  uid: string,
): Promise<AdminMediaRecord> {
  const mediaId = generateDocumentId('med');
  const path = `adminMedia/${mediaId}`;
  try {
    await setDoc(doc(db, 'adminMedia', mediaId), {
      label: input.label,
      dataUrl: input.dataUrl,
      createdAt: serverTimestamp(),
      createdBy: uid,
    });
    return {
      id: mediaId,
      label: input.label,
      dataUrl: input.dataUrl,
      createdAtMs: Date.now(),
      createdBy: uid,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteAdminMedia(mediaId: string): Promise<void> {
  const path = `adminMedia/${mediaId}`;
  try {
    await deleteDoc(doc(db, 'adminMedia', mediaId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
