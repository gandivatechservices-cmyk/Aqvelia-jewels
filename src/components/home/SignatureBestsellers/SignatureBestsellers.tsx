"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { reviewsService, type Category, type Coupon, type Product, type ReviewStats } from "utility/services";
import { findBestDisplayOffer, getComparePrice, getProductOfferLabel } from "utility/activeOffers";
import { getAttrValues } from "utility/productAttributeFilters";
import { variantCardProps } from "utility/variantPricing";
import { productSpecLine } from "lib/jewellery/productSpecLine";
import { getGroceryProductImage, getProductImages } from "constants/images";
import { useCartQuantity } from "hooks";
import { ArrowRightIcon, ChevronLeftIcon, ChevronRightIcon } from "../../icons";
import { ProductCard, ProductCardSkeleton } from "../../common/ProductCard";
import styles from "./SignatureBestsellers.module.css";

const ALL_TAB = "all";
/** Stone type values that mean the piece has no stone, so no stone tag is shown. */
const NO_STONE = new Set(["none", "no stone", "n/a", "na", "-"]);

// Real review totals per product, fetched once per visit and shared by every render.
const reviewStatsCache = new Map<string, Promise<ReviewStats | null>>();
function loadReviewStats(productId: string): Promise<ReviewStats | null> {
  let pending = reviewStatsCache.get(productId);
  if (!pending) {
    pending = reviewsService
      .list({ productId, limit: 1 })
      .then((res) => res.stats ?? null)
      .catch(() => null);
    reviewStatsCache.set(productId, pending);
  }
  return pending;
}

const stoneTag = (product: Product) => getAttrValues(product, "stone").find((value) => !NO_STONE.has(value.toLowerCase()));

type Tab = { id: string; label: string; href: string };

export type SignatureBestsellersProps = {
  title?: string;
  products: Product[];
  categories: Category[];
  offers: Coupon[];
  currency: string;
  loading?: boolean;
  wishlistedIds: string[];
  onToggleWishlist: (product: Product) => void;
};

/** Home page product carousel with category tabs, sale prices and real review stars. */
export function SignatureBestsellers({
  title = "Our Signature Bestsellers",
  products,
  categories,
  offers,
  currency,
  loading = false,
  wishlistedIds,
  onToggleWishlist,
}: SignatureBestsellersProps) {
  // A product counts towards a tab when it is in that category or one of its sub-categories.
  const topCategoryOf = useMemo(() => {
    const byId = new Map(categories.map((category) => [category._id, category]));
    return (categoryId: string) => {
      let current = byId.get(categoryId);
      while (current?.parentCategoryId && byId.has(current.parentCategoryId)) current = byId.get(current.parentCategoryId);
      return current?._id ?? categoryId;
    };
  }, [categories]);

  // Only categories that have products here get a tab, so a tab never comes up empty. The products come from
  // the bestsellers API, which covers every category in one response, so all the tabs are there from the start.
  const tabs: Tab[] = useMemo(() => {
    const used = new Set(products.map((product) => topCategoryOf(product.categoryId)));
    const categoryTabs = categories
      .filter((category) => !category.parentCategoryId && used.has(category._id))
      .map((category) => ({ id: category._id, label: category.name, href: `/category/${encodeURIComponent(category.slug)}` }));
    return [{ id: ALL_TAB, label: "All", href: "/products" }, ...categoryTabs];
  }, [categories, products, topCategoryOf]);

  const [selectedTab, setSelectedTab] = useState(ALL_TAB);
  const activeTab = tabs.find((tab) => tab.id === selectedTab) ?? tabs[0];
  const visibleProducts = useMemo(
    () => (activeTab.id === ALL_TAB ? products : products.filter((product) => topCategoryOf(product.categoryId) === activeTab.id)),
    [products, activeTab.id, topCategoryOf]
  );

  const { getQty, handleAddToCart, handleUpdateQty } = useCartQuantity({ products });
  const handleWishlist = useCallback(
    (id: string) => {
      const product = products.find((item) => item._id === id);
      if (product) onToggleWishlist(product);
    },
    [products, onToggleWishlist]
  );

  const [reviewStats, setReviewStats] = useState<Record<string, ReviewStats | null>>({});
  useEffect(() => {
    let alive = true;
    const missing = visibleProducts.filter((product) => !(product._id in reviewStats));
    if (missing.length === 0) return;
    Promise.all(missing.map(async (product) => [product._id, await loadReviewStats(product._id)] as const)).then((entries) => {
      if (alive) setReviewStats((previous) => ({ ...previous, ...Object.fromEntries(entries) }));
    });
    return () => {
      alive = false;
    };
  }, [visibleProducts, reviewStats]);

  // Carousel arrows: shown only when there is more to scroll in that direction.
  const trackRef = useRef<HTMLDivElement>(null);
  const [canScroll, setCanScroll] = useState({ back: false, forward: false });
  const updateArrows = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    setCanScroll({
      back: track.scrollLeft > 4,
      forward: track.scrollLeft + track.clientWidth < track.scrollWidth - 4,
    });
  }, []);
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    track.scrollTo({ left: 0 });
    const frame = requestAnimationFrame(updateArrows);
    const observer = new ResizeObserver(updateArrows);
    observer.observe(track);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [visibleProducts, updateArrows]);
  const scrollByPage = (direction: 1 | -1) => {
    const track = trackRef.current;
    if (track) track.scrollBy({ left: direction * track.clientWidth, behavior: "smooth" });
  };

  return (
    <section className={styles.section} aria-label={title}>
      <h2 className={styles.title}>{title}</h2>

      {tabs.length > 1 && (
        <div className={styles.tabsWrap}>
        <div className={styles.tabs} role="tablist" aria-label="Bestseller categories">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={tab.id === activeTab.id}
              className={`${styles.tab} ${tab.id === activeTab.id ? styles.tabActive : ""}`}
              onClick={(e) => {
                setSelectedTab(tab.id);
                // Bring the chosen tab (and a peek of the next one) into view
                e.currentTarget.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
        </div>
      )}

      <div className={styles.carousel}>
        <div key={activeTab.id} ref={trackRef} className={styles.track} onScroll={updateArrows}>
          {loading
            ? Array.from({ length: 4 }, (_, index) => (
                <div key={index} className={styles.item}>
                  <ProductCardSkeleton />
                </div>
              ))
            : visibleProducts.map((product, index) => {
                const { price, ...variantProps } = variantCardProps(product);
                const stone = stoneTag(product);
                const stats = reviewStats[product._id];
                const hasReviews = Boolean(stats && stats.count > 0);

                return (
                  <div key={product._id} className={styles.item} style={{ "--i": Math.min(index, 8) } as CSSProperties}>
                    <ProductCard
                      id={product._id}
                      name={product.name}
                      price={price}
                      {...variantProps}
                      currency={currency}
                      comparePrice={getComparePrice(product, findBestDisplayOffer(offers, product))}
                      offerLabel={getProductOfferLabel(offers, product, currency)}
                      image={getGroceryProductImage(product)}
                      images={getProductImages(product)}
                      brand={product.brand}
                      weight={productSpecLine(product)}
                      rating={hasReviews ? stats?.average : undefined}
                      reviewCount={hasReviews ? stats?.count : undefined}
                      tags={stone ? ["Bestseller", stone] : ["Bestseller"]}
                      priority={index < 4}
                      isWishlisted={wishlistedIds.includes(product._id)}
                      cartQty={getQty(product._id)}
                      onAddToCart={handleAddToCart}
                      onUpdateQty={handleUpdateQty}
                      onToggleWishlist={handleWishlist}
                    />
                  </div>
                );
              })}
        </div>

        {canScroll.back && (
          <button type="button" className={`${styles.arrow} ${styles.arrowBack}`} onClick={() => scrollByPage(-1)} aria-label="Previous products">
            <ChevronLeftIcon size={20} />
          </button>
        )}
        {canScroll.forward && (
          <button type="button" className={`${styles.arrow} ${styles.arrowForward}`} onClick={() => scrollByPage(1)} aria-label="More products">
            <ChevronRightIcon size={20} />
          </button>
        )}
      </div>

      {!loading && visibleProducts.length === 0 && <p className={styles.empty}>No pieces to show here right now.</p>}

      <div className={styles.shopAllRow}>
        <Link href={activeTab.href} prefetch={false} className={styles.shopAll}>
          <span>{activeTab.id === ALL_TAB ? "Shop all jewellery" : `Shop all ${activeTab.label}`}</span>
          <ArrowRightIcon size={15} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
