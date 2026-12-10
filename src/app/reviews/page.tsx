"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { StoreLayout } from "../../components/StoreLayout";
import { Container } from "../../components/layout/Container";
import { TopContentCard } from "../../components/common/TopContentCard";
import { ProductImageLightbox } from "../../components/common/ProductImageLightbox";
import { StarIcon, CheckIcon } from "../../components/icons";
import { Select } from "../../components/ui/Select";
import { ReviewPhotos, reviewDate, reviewPhotos, summarizeReviews } from "../../components/reviews";
import { getReviewerName, reviewsService, type Review } from "../../utility/services";
import { IMAGES } from "../../constants/images";
import styles from "./reviews.module.css";

const PAGE_SIZE = 100;
/** Upper limit on what this page loads (1,000 reviews), so a very large store can't stall it. */
const MAX_PAGES = 10;
/** Reviews shown at first, and added with each "Show more". */
const LIST_STEP = 10;
const GALLERY_LIMIT = 12;

type SortKey = "newest" | "highest" | "lowest";
const SORT_LABELS: Record<SortKey, string> = { newest: "Newest", highest: "Highest rated", lowest: "Lowest rated" };

/** Every published review in the store (photos an admin has hidden are already left out). */
async function loadAllReviews(): Promise<Review[]> {
  const first = await reviewsService.list({ page: 1, limit: PAGE_SIZE, sortBy: "newest" });
  const pageCount = Math.min(MAX_PAGES, Math.ceil((first?.total ?? 0) / PAGE_SIZE));
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, pageCount - 1) }, (_, index) =>
      reviewsService.list({ page: index + 2, limit: PAGE_SIZE, sortBy: "newest" })
    )
  );
  return [first, ...rest].flatMap((res) => res?.items ?? []);
}

const sorters: Record<SortKey, (a: Review, b: Review) => number> = {
  newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
  highest: (a, b) => b.rating - a.rating || b.createdAt.localeCompare(a.createdAt),
  lowest: (a, b) => a.rating - b.rating || b.createdAt.localeCompare(a.createdAt),
};

function Stars({ value, size }: { value: number; size: number }) {
  const filled = Math.round(value);
  return (
    <div className={styles.starsRow} role="img" aria-label={`${value.toFixed(1)} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, index) => (
        <span key={index} className={index < filled ? undefined : styles.starEmpty}>
          <StarIcon size={size} filled={index < filled} />
        </span>
      ))}
    </div>
  );
}

export default function ReviewsPage() {
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [sortBy, setSortBy] = useState<SortKey>("newest");
  const [starFilter, setStarFilter] = useState<number | null>(null);
  const [shown, setShown] = useState(LIST_STEP);
  const [galleryAt, setGalleryAt] = useState<number | null>(null);
  // Gallery photos that fail to load (e.g. deleted from storage) are dropped rather than shown broken.
  const [brokenPhotos, setBrokenPhotos] = useState<string[]>([]);

  useEffect(() => {
    let alive = true;
    loadAllReviews()
      .then((items) => alive && setReviews(items))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, []);

  const summary = useMemo(() => summarizeReviews(reviews ?? []), [reviews]);
  const visible = useMemo(
    () => (reviews ?? []).filter((review) => starFilter === null || Math.round(review.rating) === starFilter).sort(sorters[sortBy]),
    [reviews, starFilter, sortBy]
  );
  // Customer photos, newest first, each tied to who posted it.
  const gallery = useMemo(
    () =>
      [...(reviews ?? [])]
        .sort(sorters.newest)
        .flatMap((review) => reviewPhotos(review).map((url) => ({ url, reviewer: getReviewerName(review) })))
        .filter((photo) => !brokenPhotos.includes(photo.url))
        .slice(0, GALLERY_LIMIT),
    [reviews, brokenPhotos]
  );

  const chooseStars = (stars: number) => {
    setStarFilter((current) => (current === stars ? null : stars));
    setShown(LIST_STEP);
  };

  const loading = reviews === null && !failed;
  const hasReviews = summary.count > 0;

  return (
    <StoreLayout>
      <div className={styles.pageContainer}>
        <TopContentCard
          eyebrow="CLIENT EXPERIENCES"
          title="Happy Customers"
          subtitle="Real Stories • Genuine Reviews • Lasting Trust"
          image={IMAGES.jewelry.heroModel}
          imageAlt="Woman wearing fine jewellery"
          breadcrumbs={[{ label: "Home", href: "/" }, { label: "Reviews" }]}
          ariaLabel="Customer Reviews"
        />

        <Container>
          <div className={styles.reviewsLayout}>
            {/* LEFT: rating summary, worked out from the reviews below */}
            <div className={styles.ratingSummaryCard}>
              {loading ? (
                <p className={styles.scoreSub}>Loading reviews…</p>
              ) : hasReviews ? (
                <>
                  <div>
                    <h2 className={styles.scoreBig}>{summary.average.toFixed(1)} / 5</h2>
                    <div className={styles.scoreSub}>
                      Based on {summary.count.toLocaleString("en-IN")} customer {summary.count === 1 ? "review" : "reviews"}
                    </div>
                  </div>

                  <Stars value={summary.average} size={20} />

                  <div className={styles.distributionRows}>
                    {[5, 4, 3, 2, 1].map((stars) => {
                      const count = summary.breakdown[stars] ?? 0;
                      const percent = Math.round((count / summary.count) * 100);
                      const active = starFilter === stars;
                      return (
                        <button
                          key={stars}
                          type="button"
                          className={`${styles.distRow} ${active ? styles.distRowActive : ""}`}
                          onClick={() => chooseStars(stars)}
                          disabled={count === 0}
                          aria-pressed={active}
                          aria-label={`${stars} star: ${count} ${count === 1 ? "review" : "reviews"}${active ? ", showing only these" : ""}`}
                        >
                          <span>{stars} ★</span>
                          <span className={styles.barTrack}>
                            <span className={styles.barFill} style={{ width: `${percent}%` }} />
                          </span>
                          <span className={styles.distPct}>{percent}%</span>
                        </button>
                      );
                    })}
                  </div>
                </>
              ) : (
                <div>
                  <h2 className={styles.summaryEmptyTitle}>No reviews yet</h2>
                  <p className={styles.scoreSub}>Be the first to share how your piece looks and feels.</p>
                </div>
              )}

              <div>
                <span className={styles.shareTitle}>Share Your Experience</span>
                <p className={styles.shareText}>Open a piece from your orders and write a review on its page. You can add photos too.</p>
                <Link href="/orders" className={styles.writeReviewBtn}>
                  Write a Review
                </Link>
              </div>
            </div>

            {/* RIGHT: the reviews */}
            <div className={styles.reviewsList}>
              <div className={styles.listHeader}>
                <h2 className={styles.listTitle}>What Our Customers Say</h2>
                {hasReviews && (
                  <div className={styles.sortLabel}>
                    <span>Sort by</span>
                    <Select<SortKey>
                      variant="pill"
                      size="sm"
                      fullWidth={false}
                      menuAlign="right"
                      menuMinWidth={200}
                      ariaLabel="Sort reviews"
                      value={sortBy}
                      onChange={(key) => {
                        setSortBy(key);
                        setShown(LIST_STEP);
                      }}
                      options={(Object.keys(SORT_LABELS) as SortKey[]).map((key) => ({ value: key, label: SORT_LABELS[key] }))}
                    />
                  </div>
                )}
              </div>

              {starFilter !== null && (
                <p className={styles.filterNote}>
                  Showing {starFilter}-star reviews only.{" "}
                  <button type="button" className={styles.linkButton} onClick={() => chooseStars(starFilter)}>
                    Show all
                  </button>
                </p>
              )}

              {loading &&
                Array.from({ length: 3 }, (_, index) => <div key={index} className={`${styles.reviewCard} ${styles.skeleton}`} aria-hidden="true" />)}

              {failed && <p className={styles.emptyText}>Reviews could not be loaded right now. Please try again in a moment.</p>}

              {!loading && !failed && !hasReviews && (
                <p className={styles.emptyText}>Our customers haven&apos;t posted any reviews yet. Check back soon.</p>
              )}

              {visible.slice(0, shown).map((review) => {
                const name = getReviewerName(review);
                return (
                  <article key={review._id} className={styles.reviewCard}>
                    <div className={styles.reviewTop}>
                      <div className={styles.reviewer}>
                        <div className={styles.reviewerAvatar} aria-hidden="true">
                          {name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className={styles.reviewerName}>{name}</div>
                          {review.isVerifiedBuyer && (
                            <div className={styles.verifiedBadge}>
                              <CheckIcon size={12} style={{ display: "inline", marginRight: 4 }} />
                              Verified Buyer
                            </div>
                          )}
                        </div>
                      </div>
                      <div className={styles.reviewMeta}>
                        <Stars value={review.rating} size={13} />
                        <span className={styles.reviewDate}>{reviewDate(review)}</span>
                      </div>
                    </div>

                    {review.comment?.trim() && <p className={styles.reviewText}>&ldquo;{review.comment.trim()}&rdquo;</p>}
                    <ReviewPhotos photos={reviewPhotos(review)} reviewer={name} max={5} />
                    <Link href={`/products/${review.productId}`} prefetch={false} className={styles.productLink}>
                      See the piece
                    </Link>
                  </article>
                );
              })}

              {visible.length > shown && (
                <button type="button" className={styles.showMoreBtn} onClick={() => setShown((count) => count + LIST_STEP)}>
                  Show more reviews ({visible.length - shown} left)
                </button>
              )}
            </div>
          </div>

          {/* Photos customers added to their reviews */}
          {gallery.length > 0 && (
            <section className={styles.gallerySection} aria-label="Customer photos">
              <div className={styles.galleryHeader}>
                <h3 className={styles.galleryTitle}>From Our Customers</h3>
                <p className={styles.gallerySub}>Photos shared with their reviews</p>
              </div>

              <div className={styles.galleryGrid}>
                {gallery.map((photo, index) => (
                  <button
                    key={photo.url + index}
                    type="button"
                    className={styles.galleryCard}
                    onClick={() => setGalleryAt(index)}
                    aria-label={`View photo from ${photo.reviewer}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photo.url}
                      alt=""
                      className={styles.galleryImg}
                      loading="lazy"
                      decoding="async"
                      onError={() => setBrokenPhotos((list) => (list.includes(photo.url) ? list : [...list, photo.url]))}
                    />
                  </button>
                ))}
              </div>
            </section>
          )}
        </Container>
      </div>

      {galleryAt !== null && (
        <ProductImageLightbox
          isOpen
          onClose={() => setGalleryAt(null)}
          images={gallery.map((photo) => photo.url)}
          initialIndex={galleryAt}
          title="Customer photos"
        />
      )}
    </StoreLayout>
  );
}
