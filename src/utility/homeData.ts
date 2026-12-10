import { catalogService, offersService, reviewsService, type Category, type Coupon, type Product, type Review } from "utility/services";

/**
 * Home page data store (stale-while-revalidate), one independent slot per section.
 *
 * Each section loads and shows on its own: the collections need only the (small) category list, so they
 * appear as soon as it arrives instead of waiting for the much larger product list and the offers.
 *
 * Every slot is kept in memory for the whole browser session, so going to another page and back shows the
 * home page instantly with no loading state and no request. If a copy is older than the TTL it is still
 * shown straight away and refreshed quietly in the background. A full page refresh starts clean.
 */

const FRESH_FOR_MS = 5 * 60 * 1000;

export type HomeSlot<T> = {
  /** The last loaded value (even if stale), or null when nothing was loaded yet. */
  peek: () => T | null;
  /** True when the cached copy is recent enough that no request is needed. */
  isFresh: () => boolean;
  /** Loads the value once; concurrent callers share the same request. */
  load: () => Promise<T>;
  /** Drops the cached copy so the next visit loads fresh data. */
  clear: () => void;
};

function createSlot<T>(fetcher: () => Promise<T>): HomeSlot<T> {
  let cache: { data: T; at: number } | null = null;
  let inFlight: Promise<T> | null = null;

  return {
    peek: () => cache?.data ?? null,
    isFresh: () => !!cache && Date.now() - cache.at < FRESH_FOR_MS,
    clear: () => {
      cache = null;
    },
    load: () => {
      if (inFlight) return inFlight;
      inFlight = fetcher()
        .then((data) => {
          cache = { data, at: Date.now() };
          return data;
        })
        .finally(() => {
          inFlight = null;
        });
      return inFlight;
    },
  };
}

/** Starts downloading images early, so they are already in the browser cache when their tiles are drawn. */
function warmImages(urls: Array<string | undefined>) {
  if (typeof window === "undefined") return;
  urls.forEach((url) => {
    if (!url) return;
    const img = new Image();
    img.decoding = "async";
    img.src = url;
  });
}

/** Number of collection tiles on the home page (see CollectionShowcase `limit`). */
const HOME_COLLECTION_TILES = 6;

/** Top-level categories: the "Explore the collection" grid. */
export const homeCategories = createSlot<Category[]>(async () => {
  const categories = (await catalogService.listRootCategories()) || [];
  warmImages(categories.slice(0, HOME_COLLECTION_TILES).map((category) => category.imageUrl));
  return categories;
});

/** Most pieces shown under each category tab of "Our Signature Bestsellers". */
const HOME_BESTSELLERS_PER_CATEGORY = 8;

/**
 * "Our Signature Bestsellers": the best sellers of every category in one request, so every category tab is
 * there and filled from the start (the backend ranks by units sold, then newest).
 */
export const homeBestsellers = createSlot<Product[]>(() =>
  catalogService.listBestsellers({ perCategory: HOME_BESTSELLERS_PER_CATEGORY })
);

/** Live offers across all domains: the badges and "was" prices on product cards. */
export const homeOffers = createSlot<Coupon[]>(async () => {
  const domains = await catalogService.listDomains();
  const domainIds = [...new Set((domains || []).map((d) => d._id))];
  const offersByDomain = await Promise.all(domainIds.map((id) => offersService.listActive(id).catch(() => [] as Coupon[])));
  return offersByDomain.flat();
});

/** Number of review cards in "Worn with Elegance, Loved Forever". */
export const HOME_REVIEW_COUNT = 3;

/**
 * Real customer reviews for the home page: the best rated ones that say something, with photo reviews first.
 * Empty when the store has none yet, and the section is then left out.
 */
export const homeReviews = createSlot<Review[]>(async () => {
  const res = await reviewsService.list({ sortBy: "highest", limit: 30 });
  const hasPhoto = (review: Review) => (review.images ?? []).some((image) => image.isActive && image.url);
  const picked = (res?.items || [])
    .filter((review) => review.rating >= 4 && (review.comment?.trim() || hasPhoto(review)))
    .sort((a, b) => Number(hasPhoto(b)) - Number(hasPhoto(a)))
    .slice(0, HOME_REVIEW_COUNT);
  warmImages(picked.map((review) => review.images?.find((image) => image.isActive)?.url));
  return picked;
});

/** Drop every cached section (e.g. after an admin change) so the next visit loads fresh data. */
export const invalidateHomeData = () => {
  homeCategories.clear();
  homeBestsellers.clear();
  homeOffers.clear();
  homeReviews.clear();
};
