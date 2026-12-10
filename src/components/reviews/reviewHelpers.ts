import type { Review, ReviewStats } from "utility/services";

/** Photos the shopper added that an admin has not hidden. */
export const reviewPhotos = (review: Review): string[] =>
  (review.images ?? []).filter((image) => image.isActive && image.url).map((image) => image.url);

/** "14 Oct 2026" */
export const reviewDate = (review: Review) =>
  new Date(review.createdAt).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

/** Average, count and star breakdown worked out from the reviews given. */
export function summarizeReviews(reviews: Review[]): ReviewStats {
  const breakdown: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let sum = 0;
  for (const review of reviews) {
    const stars = Math.min(5, Math.max(1, Math.round(review.rating)));
    breakdown[stars] += 1;
    sum += review.rating;
  }
  return { average: reviews.length ? sum / reviews.length : 0, count: reviews.length, breakdown };
}
