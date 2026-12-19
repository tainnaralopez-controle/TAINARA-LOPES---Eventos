import type { ReviewRecord } from '../types';

export interface ReviewStats {
  count: number;
  average: number | null;
}

export function filterPublicReviews(reviews: ReviewRecord[]): ReviewRecord[] {
  return reviews.filter(
    (review) => review.status === 'approved' && review.consentToPublish === true,
  );
}

export function calculateReviewStats(reviews: ReviewRecord[]): ReviewStats {
  const validReviews = filterPublicReviews(reviews).filter(
    (review) => Number.isInteger(review.rating) && review.rating >= 1 && review.rating <= 5,
  );

  if (validReviews.length === 0) {
    return { count: 0, average: null };
  }

  const total = validReviews.reduce((acc, item) => acc + item.rating, 0);
  const average = Math.round((total / validReviews.length) * 10) / 10;

  return {
    count: validReviews.length,
    average,
  };
}
