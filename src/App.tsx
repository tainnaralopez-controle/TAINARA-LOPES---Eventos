import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from './firebase';
import {
  fetchAdminMedia,
  fetchApprovedReviews,
  fetchSiteProfile,
  fetchSocialPosts,
  submitPublicReview,
} from './services/firestoreService';
import { resolveMediaSource } from './utils/imageUpload';
import { buildWhatsAppUrl, DEFAULT_SITE_PROFILE } from './utils/whatsapp';
import type {
  AdminMediaRecord,
  ReviewRecord,
  SiteProfileSettings,
  SocialPostRecord,
} from './types';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { SpacesShowcaseSection } from './components/SpacesShowcaseSection';
import { ContractingStepsSection } from './components/ContractingStepsSection';
import { ReviewsSection } from './components/ReviewsSection';
import { ClosingSection } from './components/ClosingSection';
import { Footer } from './components/Footer';
import { AdminModal } from './components/AdminModal';
import { PrivacyNoticeModal } from './components/PrivacyNoticeModal';

export default function App() {
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewsError, setReviewsError] = useState<string | null>(null);

  const [socialPosts, setSocialPosts] = useState<SocialPostRecord[]>([]);
  const [adminMedia, setAdminMedia] = useState<AdminMediaRecord[]>([]);
  const [siteProfile, setSiteProfile] = useState<SiteProfileSettings>({
    ...DEFAULT_SITE_PROFILE,
  });

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [adminOpen, setAdminOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);

  const loadPublicData = useCallback(async () => {
    setReviewsLoading(true);
    setReviewsError(null);
    try {
      const [approved, posts, profile, mediaList] = await Promise.all([
        fetchApprovedReviews(),
        fetchSocialPosts().catch(() => [] as SocialPostRecord[]),
        fetchSiteProfile(),
        fetchAdminMedia().catch(() => [] as AdminMediaRecord[]),
      ]);
      setReviews(approved);
      setSocialPosts(posts);
      setSiteProfile(profile);
      setAdminMedia(mediaList);
    } catch {
      setReviewsError(
        'Não foi possível carregar as avaliações no momento. Tente atualizar a página em instantes.',
      );
    } finally {
      setReviewsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPublicData();
  }, [loadPublicData]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
    });
    return unsubscribe;
  }, []);

  const mediaMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const item of adminMedia) {
      map[item.id] = item.dataUrl;
    }
    return map;
  }, [adminMedia]);

  const resolvedSiteProfile = useMemo<SiteProfileSettings>(
    () => ({
      ...siteProfile,
      heroPortraitUrl: resolveMediaSource(siteProfile.heroPortraitUrl, mediaMap),
      closingPortraitUrl: resolveMediaSource(
        siteProfile.closingPortraitUrl,
        mediaMap,
      ),
      workPhoto1Url: resolveMediaSource(siteProfile.workPhoto1Url, mediaMap),
      workPhoto2Url: resolveMediaSource(siteProfile.workPhoto2Url, mediaMap),
      workPhoto3Url: resolveMediaSource(siteProfile.workPhoto3Url, mediaMap),
      workPhoto4Url: resolveMediaSource(siteProfile.workPhoto4Url, mediaMap),
    }),
    [siteProfile, mediaMap],
  );

  async function handleReviewSubmit(payload: {
    clientName: string;
    company: string;
    rating: number;
    comment: string;
    eventReference: string;
    consentToPublish: boolean;
    photo1Url: string;
    photo2Url: string;
    photo3Url: string;
  }) {
    await submitPublicReview(payload);
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-[#F8F5EE] text-[#16252C]">
        <Navbar whatsappPhone={resolvedSiteProfile.whatsappPhone} />

        <main className="flex-1">
          <HeroSection
            whatsappPhone={resolvedSiteProfile.whatsappPhone}
            heroImageUrl={resolvedSiteProfile.heroPortraitUrl}
          />
          <SpacesShowcaseSection />
          <ContractingStepsSection />
          <ReviewsSection
            reviews={reviews}
            loading={reviewsLoading}
            loadError={reviewsError}
            onSubmitReview={handleReviewSubmit}
            onOpenPrivacy={() => setPrivacyOpen(true)}
          />
          <ClosingSection siteProfile={resolvedSiteProfile} />
        </main>

        <Footer
          siteProfile={resolvedSiteProfile}
          onOpenAdmin={() => setAdminOpen(true)}
          onOpenPrivacy={() => setPrivacyOpen(true)}
        />

        <AdminModal
          isOpen={adminOpen}
          onClose={() => setAdminOpen(false)}
          user={currentUser}
          socialPosts={socialPosts}
          siteProfile={siteProfile}
          adminMedia={adminMedia}
          mediaMap={mediaMap}
          onDataUpdated={loadPublicData}
        />

        <PrivacyNoticeModal
          isOpen={privacyOpen}
          onClose={() => setPrivacyOpen(false)}
          contactEmail={resolvedSiteProfile.contactEmail}
          whatsappPhone={resolvedSiteProfile.whatsappPhone}
          whatsappUrl={buildWhatsAppUrl(
            undefined,
            resolvedSiteProfile.whatsappPhone,
          )}
        />
      </div>
    </ErrorBoundary>
  );
}
