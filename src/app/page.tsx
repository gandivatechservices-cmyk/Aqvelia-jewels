"use client";

import { useMemo } from "react";
import Link from "next/link";
import { StoreLayout } from "../components/StoreLayout";
import { Container } from "../components/layout/Container";
import {
  HeroBanner,
  VideoBanner,
  FeatureBanner,
  SplitFeature,
  ServiceBenefits,
} from "../components/common";
import { CollectionShowcase } from "../components/category";
import { ShopDiamondsByShape } from "../components/diamonds";
import { SignatureBestsellers } from "../components/home/SignatureBestsellers";
import { ReviewPhotos, reviewDate, reviewPhotos } from "../components/reviews";
import { getReviewerName, type Category } from "../utility/services";
import { homeBestsellers, homeCategories, homeOffers, homeReviews } from "../utility/homeData";
import { useWishlist, useStoreCurrency, useDisplayCurrency, useHomeSlot } from "hooks";
import { IMAGES } from "../constants/images";
import { ArrowRightIcon, StarIcon } from "../components/icons";
import styles from "./home.module.css";

export default function HomePage() {
  useDisplayCurrency(); // re-render offer labels when the shopper changes currency
  // Each section loads on its own (see utility/homeData.ts) and shows as soon as its own request is done:
  // the collections don't wait for the big product list, and the products don't wait for the offers.
  // Data is kept in memory, so coming back to this page shows it instantly with no request, and it is
  // only refreshed in the background when it has gone stale.
  const { data: categoriesData, error: categoriesError } = useHomeSlot(homeCategories);
  const { data: productsData, error: productsError } = useHomeSlot(homeBestsellers);
  const { data: offersData } = useHomeSlot(homeOffers);
  const { data: reviews } = useHomeSlot(homeReviews);

  const { productIds: wishlistedIds, toggle: toggleWishlist } = useWishlist();

  const categoriesLoading = !categoriesData && !categoriesError;
  const productsLoading = !productsData && !productsError;

  // Prioritize jewelry categories
  const categories = useMemo(() => {
    const priorityKeywords = ["ring", "necklace", "earring", "bracelet", "pendant", "bangle", "men", "wedding", "bridal", "gold", "diamond", "jewel"];
    // Matched against the start of each word, so "ring" doesn't also match "Earrings", nor "men" match "Women".
    const score = (cat: Category) => {
      const words = `${cat.slug} ${cat.name}`.toLowerCase().split(/[^a-z0-9]+/);
      const index = priorityKeywords.findIndex((k) => words.some((word) => word.startsWith(k)));
      return index === -1 ? 999 : index;
    };
    // Collections with nothing to buy yet are left out, so no tile says "0 Pieces" and opens an empty page.
    const withProducts = (categoriesData || []).filter((cat) => cat.productCount === undefined || cat.productCount > 0);
    return withProducts.sort((a, b) => score(a) - score(b));
  }, [categoriesData]);
  // Already only live products, best sellers first, with every category covered (see homeBestsellers).
  const products = useMemo(() => productsData ?? [], [productsData]);
  const activeOffers = useMemo(() => offersData || [], [offersData]);

  const currency = useStoreCurrency();

  return (
    <StoreLayout>
      {/* 1. HERO BANNER */}
      <HeroBanner
        title={
          <>
            <span>Elegance in</span>
            <span>Every Diamond</span>
          </>
        }
        subtitle="Certified Brilliance. Exceptional Quality. Forever Yours."
        primaryCtaText="Shop Now"
        primaryCtaHref="/products"
        imageSrc={IMAGES.jewelry.heroModel}
        imageAlt="Model wearing luxury emerald and diamond necklace"
      />

      <Container>
        <div className={styles.homeContainer}>
          {/* 2. SERVICE BENEFITS TRUST STRIP */}
          <ServiceBenefits />

          {/* 3. EXPLORE THE COLLECTION (BENTO GRID) */}
          <CollectionShowcase
            title="Explore the collection"
            viewAllText="View all collections"
            viewAllHref="/categories"
            categories={categories}
            limit={6}
            loading={categoriesLoading}
            error={categoriesError}
          />

          {/* 4. MANUFACTURING & CRAFTSMANSHIP EDITORIAL BANNER */}
          <VideoBanner
            eyebrow="Our Craft"
            title="Explore Our Manufacturing"
            subtitle="From Raw Material to Masterpiece"
            videoSrc="/assets/videos/manufacturing.mp4"
            imageSrc={IMAGES.jewelry.manufacturingCraftsman}
            imageAlt="Jeweler setting diamonds by hand"
            ctaText="Discover Our Craft"
            ctaHref="/manufacturing"
            steps={["Design", "Casting", "Stone Setting", "Polishing", "Certification"]}
          />

          {/* 5. SIGNATURE BESTSELLERS: category tabs + product carousel */}
          <SignatureBestsellers
            products={products}
            categories={categories}
            offers={activeOffers}
            currency={currency}
            loading={productsLoading}
            wishlistedIds={wishlistedIds}
            onToggleWishlist={(product) => toggleWishlist(product._id, product)}
          />

        </div>
      </Container>

      {/* CERTIFIED DIAMONDS: full-width split section, outside the page container so the picture runs edge to edge */}
      <SplitFeature
        eyebrow="Certified Brilliance"
        title={
          <>
            Certified.
            <br />
            Selected with confidence.
          </>
        }
        description="Every diamond is independently graded for cut, colour, clarity and carat weight, so every detail is clear before you choose."
        details={[
          { label: "Cut", text: "How well the stone returns light. It decides the sparkle." },
          { label: "Colour", text: "Graded on a scale from D (colourless) to Z." },
          { label: "Clarity", text: "How free the stone is of marks, from flawless to included." },
          { label: "Carat", text: "The weight of the diamond, listed to two decimals." },
        ]}
        imageSrc={IMAGES.jewelry.categories.rings}
        imageAlt="Certified round diamond solitaire ring in yellow gold"
        imagePosition="40% 55%"
        ctaText="Ask about certification"
        ctaHref="/contact"
      />

      <Container>
        <div className={styles.homeContainerAfter}>
          {/* DIAMONDS: shop by stone shape, for each diamond type */}
          <ShopDiamondsByShape />
        </div>
      </Container>

      {/* 6. CUSTOM JEWELLERY: full-width banner, outside the page container so the picture runs edge to edge */}
      <FeatureBanner
        eyebrow="Bespoke Atelier"
        title="Custom Jewellery"
        subtitle="Bring Your Dream to Life"
        description="Tell us what you imagine. Our master artisans sketch, cast and set it by hand, made only for you."
        points={["Free design consultation", "Choose your metal and stones", "Handcrafted and insured delivery"]}
        imageSrc={IMAGES.jewelry.customPromo}
        imageAlt="Jeweller holding a handmade diamond solitaire ring at the workbench"
        imagePosition="60% 45%"
        ctaText="Get Started"
        ctaHref="/custom-jewellery"
      />

      <Container>
        <div className={styles.homeContainerAfter}>

          {/* 7. CUSTOMER TESTIMONIALS: real reviews with their photos; left out until the store has some */}
          {reviews && reviews.length > 0 && (
            <section aria-label="Customer Testimonials">
              <div className={styles.sectionHeader}>
                <div className={styles.sectionTitleGroup}>
                  <h2 className={styles.sectionTitle}>Worn With Elegance, Loved Forever</h2>
                  <p className={styles.sectionSubtitle}>Real stories and genuine reviews from our patrons</p>
                </div>
                <Link href="/reviews" className={styles.viewAllLink}>
                  <span>View All Reviews</span>
                  <ArrowRightIcon size={14} aria-hidden="true" />
                </Link>
              </div>

              <div className={styles.testimonialsGrid}>
                {reviews.map((review) => {
                  const name = getReviewerName(review);
                  const stars = Math.round(review.rating);
                  return (
                    <article key={review._id} className={styles.testimonialCard}>
                      <ReviewPhotos photos={reviewPhotos(review)} reviewer={name} variant="cover" />
                      <div className={styles.testimonialBody}>
                        <div className={styles.starsRow} role="img" aria-label={`${stars} out of 5 stars`}>
                          {Array.from({ length: stars }).map((_, index) => (
                            <StarIcon key={index} size={13} filled />
                          ))}
                        </div>
                        {review.comment?.trim() && <p className={styles.testimonialQuote}>&ldquo;{review.comment.trim()}&rdquo;</p>}
                        <div className={styles.testimonialAuthor}>
                          <div className={styles.authorAvatar} aria-hidden="true">
                            {name.charAt(0).toUpperCase()}
                          </div>
                          <div className={styles.authorDetails}>
                            <span className={styles.authorName}>{name}</span>
                            <span className={styles.authorLocation}>
                              {review.isVerifiedBuyer ? "Verified Buyer · " : ""}
                              {reviewDate(review)}
                            </span>
                          </div>
                        </div>
                        <Link href={`/products/${review.productId}`} prefetch={false} className={styles.testimonialProductLink}>
                          See the piece
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {/* 8. LUXURY TRUST BANNER ("Luxury. Trust. Forever.") */}
          <section className={styles.luxuryTrustBanner} aria-label="Luxury Trust Forever">
            <div className={styles.luxuryTrustHero}>
              <div className={styles.luxuryTrustText}>
                <h2 className={styles.luxuryTrustTitle}>Luxury. Trust. Forever.</h2>
                <Link href="/products" className={styles.luxuryTrustCta}>
                  Shop Collection
                </Link>
              </div>

              <div className={styles.luxuryTrustImageWrapper}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={IMAGES.jewelry.luxuryTrust}
                  alt="Fine diamond solitaire ring on luxury slate"
                  className={styles.luxuryTrustImg}
                />
              </div>
            </div>
          </section>
        </div>
      </Container>
    </StoreLayout>
  );
}
