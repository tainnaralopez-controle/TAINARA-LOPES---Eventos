export type ReviewStatus = 'pending' | 'approved' | 'rejected';

export interface ReviewRecord {
  id: string;
  clientName: string;
  company: string;
  rating: number;
  comment: string;
  eventReference: string;
  consentToPublish: boolean;
  status: ReviewStatus;
  createdAtMs: number;
  reviewedAtMs?: number;
  moderatedBy?: string;
  photoUrls?: string[];
}

export interface ReviewFormInput {
  clientName: string;
  company: string;
  rating: number;
  comment: string;
  eventReference: string;
  consentToPublish: boolean;
  honeypot?: string;
  photoUrls?: string[];
}

export interface AdminMediaRecord {
  id: string;
  label: string;
  dataUrl: string;
  createdAtMs: number;
  createdBy: string;
}

export interface SocialPostRecord {
  id: string;
  imageUrl: string;
  caption: string;
  postUrl: string;
  displayOrder: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface SocialPostFormInput {
  imageUrl: string;
  caption: string;
  postUrl: string;
  displayOrder: number;
}

export interface SiteProfileSettings {
  heroPortraitUrl: string;
  closingPortraitUrl: string;
  workPhoto1Url: string;
  workPhoto2Url: string;
  workPhoto3Url: string;
  workPhoto4Url: string;
  contactEmail: string;
  whatsappPhone: string;
  instagramHandle: string;
  instagramUrl: string;
  locationAddress: string;
  locationUrl: string;
}
