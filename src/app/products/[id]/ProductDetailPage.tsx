"use client";

import { productSpecLine } from "../../../lib/jewellery/productSpecLine";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { StoreLayout } from "../../../components/StoreLayout";
import { Container } from "../../../components/layout/Container";
import { Rating } from "../../../components/ui/Rating";
import { Tabs } from "../../../components/ui/Tabs";
import { ProductCard, ProductImageLightbox, ProductGallery, RichText } from "../../../components/common";
import { Skeleton } from "../../../components/ui/Skeleton";
import { EmptyState } from "../../../components/ui/EmptyState";
import { Button } from "../../../components/ui/Button";
import { getApplicableOffers, getMrpComparePrice, getVisibleOffers, offerShortLabel } from "../../../utility/activeOffers";
import {
  ArrowRightIcon,
  CheckIcon,
  ExpandIcon,
  HeartIcon,
  DiamondIcon,
  MinusIcon,
  PlusIcon,
  RefreshCwIcon,
  ShieldCheckIcon,
  TruckIcon,
  ShoppingBagIcon,
  ShareIcon,
} from "../../../components/icons";
import { App } from "antd";
import {
  catalogService,
  DIAMOND_ORIGIN_LABELS,
  diamondMatchesVariant,
  diamondQuantity,
  diamondSpecLine,
  diamondsService,
  diamondTotalCarat,
  offersService,
  reviewsService,
  type Category,
  type Coupon,
  type Product,
  type ProductDiamond,
  type Variant,
} from "../../../utility/services";
import { useAuth, useCart, useWishlist, useProductCart, useCartQuantity, useStoreCurrency, useDisplayCurrency } from "hooks";
import { formatDisplayPrice } from "../../../lib/currency/displayCurrencyStore";
import { localizeMoneyText } from "../../../lib/currency/moneyText";
import { IMAGES, getGroceryProductImage, getProductImages } from "../../../constants/images";
import { ProductReviews } from "./ProductReviews";
import styles from "./product.module.css";

function formatLabel(value: string) {
  const spaced = value.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/[_-]+/g, " ");
  return spaced.replace(/\w\S*/g, (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase());
}

function getProductWeight(p: Product): string {
  if (p.attributes?.weight) return p.attributes.weight;
  if (p.attributes?.unit) return p.attributes.unit;
  if (p.attributes?.packSize) return p.attributes.packSize;
  const nameLower = (p.name || "").toLowerCase();
  if (nameLower.includes("almond") || nameLower.includes("cashew") || nameLower.includes("trail")) return "250g";
  if (nameLower.includes("chip")) return "150g";
  if (nameLower.includes("banana")) return "1 kg";
  if (nameLower.includes("apple")) return "6 pack";
  if (nameLower.includes("tomato")) return "500g";
  if (nameLower.includes("milk")) return "1 Litre";
  return "Pack";
}

import { colorFullName, formatUnit, uniqueVariantLabels } from "utility/variantLabels";
import { VariantSelector, canGroupVariants } from "./VariantSelector";
import { SizeSelector } from "components/common/SizeSelector";
import SpecList from "components/common/SpecList/SpecList";
import { detectSizeGuide, isGuideKey } from "constants/sizeGuides";
import { LOW_STOCK_THRESHOLD, variantCardProps } from "utility/variantPricing";

function formatVariantOptionLabel(v: Variant, index: number): string {
  if (v.attributes?.weight) {
    return v.attributes.unit ? `${v.attributes.weight} · ${formatUnit(v.attributes.unit)}` : v.attributes.weight;
  }
  if (v.attributes?.size) return v.attributes.size;
  if (v.attributes?.packSize) return v.attributes.packSize;
  if (v.attributes && Object.keys(v.attributes).length > 0) {
    const metal = v.attributes.metal ?? "";
    return Object.entries(v.attributes)
      .map(([key, value]) => ({
        key,
        text: key === "unit" ? formatUnit(value) : /colou?r/i.test(key) && value ? colorFullName(value, metal) : value,
      }))
      // "Silver / 925 / Silver" says silver twice, so a colour that only repeats the metal is left out
      .filter(({ key, text }) => !(/colou?r/i.test(key) && metal && text.toLowerCase() === metal.trim().toLowerCase()))
      .map(({ text }) => text)
      .join(" / ");
  }

  // No attributes to describe this option — fall back to its name, then the SKU.
  if (v.name?.trim()) return v.name.trim();

  if (v.sku) {
    const match = v.sku.match(/(\d+\s*(?:g|kg|ml|l|pack|pcs|pieces))/i);
    if (match) return match[0].toUpperCase();
    const parts = v.sku.split("-");
    const lastPart = parts[parts.length - 1];
    if (lastPart && lastPart.length <= 8) return lastPart;
    return v.sku;
  }

  return `Option ${index + 1}`;
}

type ProductDetailPageProps = {
  /** Fetched on the server so the first HTML already contains the product (good for SEO). */
  initialProduct?: Product | null;
  initialCategories?: Category[] | null;
};

/** Grading rows shown for a diamond; empty values are left out. */
function diamondSpecRows(diamond: ProductDiamond): Array<[string, string]> {
  const quantity = diamondQuantity(diamond);
  const totalCarat = diamondTotalCarat(diamond);
  const rows: Array<[string, string | undefined]> = [
    ["Type", diamond.origin ? DIAMOND_ORIGIN_LABELS[diamond.origin] : undefined],
    ["Number of stones", String(quantity)],
    ["Carat weight", diamond.caratWeight !== undefined && diamond.caratWeight !== null ? `${diamond.caratWeight} ct${quantity > 1 ? " each" : ""}` : undefined],
    ["Total carat weight", quantity > 1 && totalCarat !== undefined ? `${totalCarat} ct` : undefined],
    ["Shape", diamond.shape],
    ["Colour", diamond.color],
    ["Clarity", diamond.clarity],
    ["Cut", diamond.cut],
    ["Polish", diamond.polish],
    ["Symmetry", diamond.symmetry],
    ["Fluorescence", diamond.fluorescence],
    ["Measurements", diamond.measurements],
    ["Certificate", [diamond.certificateLab, diamond.certificateNumber].filter(Boolean).join(" ") || undefined],
  ];
  return rows.filter((row): row is [string, string] => Boolean(row[1]));
}

/** Only real web links are shown as a certificate link. */
const isWebLink = (url?: string) => Boolean(url && /^https?:\/\//i.test(url));

export default function ProductDetailPage({
  initialProduct = null,
  initialCategories = null,
}: ProductDetailPageProps) {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { isAuthenticated, user } = useAuth();
  const { productIds: wishlistedIds, toggle: toggleWishlist } = useWishlist();

  const [product, setProduct] = useState<Product | null>(initialProduct);
  const [categories, setCategories] = useState<Category[]>(initialCategories ?? []);
  const [activeOffers, setActiveOffers] = useState<Coupon[]>([]);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [reviewsSummary, setReviewsSummary] = useState<{ average: number; count: number }>({
    average: 0,
    count: 0,
  });
  const [activeTabKey, setActiveTabKey] = useState<string>("details");
  // Diamonds set in this product, kept with the product id they were loaded for so another product's never show.
  const [loadedDiamonds, setLoadedDiamonds] = useState<{ productId: string; items: ProductDiamond[] } | null>(null);
  const [diamondLightbox, setDiamondLightbox] = useState<{ images: string[]; index: number; title: string } | null>(null);

  const handleReviewsChange = useCallback((summary: { average: number; count: number }) => {
    setReviewsSummary(summary);
  }, []);

  const [loading, setLoading] = useState(!initialProduct);
  const [error, setError] = useState<string | null>(null);

  // Gallery
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  // Variant selection
  const [selections, setSelections] = useState<Record<string, string> | null>(null);
  const [manualVariantId, setManualVariantId] = useState<string | null>(null);

  // Load product data
  // Every request below runs at the same time and fills in its own part of the page as soon as it arrives.
  // The product itself never waits for categories, related products or reviews.
  useEffect(() => {
    const id = params.id;
    if (!id) return;
    let alive = true;
    // `loading` already starts true when there is no server product; this covers moving to another product.
    if (!initialProduct) queueMicrotask(() => alive && setLoading(true));

    catalogService
      .getProduct(id)
      .then((prod) => {
        if (!alive) return;
        setProduct(prod);
        setError(null);
        setLoading(false);

        offersService
          .listActive(prod.domainId)
          .then((offers) => alive && setActiveOffers(offers))
          .catch(() => alive && setActiveOffers([]));

        // Only this category's products (instead of a general list filtered afterwards)
        catalogService
          .listProducts({ categoryId: prod.categoryId, limit: 6 })
          .then((res) => alive && setRelatedProducts(res.items.filter((p) => p._id !== id)))
          .catch(() => {});
      })
      .catch((err: unknown) => {
        if (!alive) return;
        // A product already shown from the server stays on screen if this refresh fails
        if (!initialProduct) setError(err instanceof Error ? err.message : "Failed to load product details.");
        setLoading(false);
      });

    // The server already sent the categories in the common case
    if (!initialCategories || initialCategories.length === 0) {
      catalogService
        .listCategories()
        .then((cats) => alive && setCategories(cats || []))
        .catch(() => {});
    }

    diamondsService
      .listForProduct(id)
      .then((items) => alive && setLoadedDiamonds({ productId: id, items }))
      .catch(() => alive && setLoadedDiamonds({ productId: id, items: [] }));

    reviewsService
      .list({ productId: id })
      .then((res) => {
        if (!alive) return;
        const items = res.items;
        setReviewsSummary(
          items.length > 0
            ? { average: items.reduce((s, r) => s + r.rating, 0) / items.length, count: items.length }
            : { average: 0, count: 0 }
        );
      })
      .catch(() => {});

    return () => {
      alive = false;
    };
  }, [params.id, initialProduct, initialCategories]);

  const currency = useStoreCurrency();
  useDisplayCurrency(); // re-render prices when the shopper changes currency

  const userId = (user?._id ?? user?.id ?? null) as string | null;
  const applicableOffers = useMemo(
    () => (product ? getApplicableOffers(getVisibleOffers(activeOffers, userId), product) : []),
    [activeOffers, product, userId]
  );
  const category = categories.find((c) => c._id === product?.categoryId);

  // Variants calculation
  const variants = useMemo(() => product?.variants || [], [product]);
  const variantLabels = useMemo(() => uniqueVariantLabels(variants, formatVariantOptionLabel), [variants]);
  // Frontend-only size / length (ring size, necklace length). Not part of the cart/order payload yet.
  const [pickedGuideSize, setPickedGuideSize] = useState("");
  const optionKeys = useMemo(
    () => Array.from(new Set(variants.flatMap((v) => Object.keys(v.attributes || {})))),
    [variants]
  );

  const defaultVariant = useMemo(
    () => variants.find((v) => v.stock > 0) || variants[0] || null,
    [variants]
  );
  const activeSelections = useMemo(
    () => selections ?? (defaultVariant?.attributes || {}),
    [selections, defaultVariant]
  );

  const variant = useMemo(() => {
    if (variants.length === 0) return null;
    if (manualVariantId) {
      const manualMatch = variants.find((v) => v._id === manualVariantId);
      if (manualMatch) return manualMatch;
    }
    if (optionKeys.length === 0) return defaultVariant;
    return (
      variants.find((v) =>
        optionKeys.every((key) => v.attributes?.[key] === activeSelections[key])
      ) || defaultVariant
    );
  }, [variants, manualVariantId, optionKeys, activeSelections, defaultVariant]);

  // The selected variant's name goes in the title (the option buttons stay short: "100 · Pack of 2").
  const variantName = variant?.name?.trim();
  const productTitle =
    !product || !variantName || variants.length < 2
      ? product?.name
      : variantName.toLowerCase().includes(product.name.toLowerCase())
      ? variantName
      : `${product.name} – ${variantName}`;

  const price = variant?.price ?? product?.basePrice ?? 0;
  const comparePrice =
    (variant?.basePrice && variant.basePrice > price ? variant.basePrice : undefined) ??
    (product ? getMrpComparePrice(product, price) : undefined) ??
    (product?.attributes?.comparePrice ? Number(product.attributes.comparePrice) : undefined);
  const hasDiscount = Boolean(comparePrice && comparePrice > price);
  const discountPercent = hasDiscount
    ? Math.round(((comparePrice! - price) / comparePrice!) * 100)
    : 0;
  const savingsAmount = hasDiscount ? comparePrice! - price : 0;

  const stock = variant?.stock ?? product?.variants?.[0]?.stock ?? 10;
  const isOutOfStock = stock <= 0;

  // Gallery images: selected variant's images first, then the product's main images
  const galleryImages = useMemo(() => {
    const list = [
      ...(variant?.images || []),
      ...(product?.images || []),
    ].filter(Boolean);

    const uniqueList = Array.from(new Set(list));
    if (uniqueList.length > 0) return uniqueList;
    return [product ? getGroceryProductImage(product) : IMAGES.placeholders.product];
  }, [product, variant]);

  const activeImage = galleryImages[selectedImageIndex] || galleryImages[0];
  const isWishlisted = product ? wishlistedIds.includes(product._id) : false;

  // Share: the phone's own share sheet when there is one, otherwise copy the link.
  const { message } = App.useApp();
  const shareProduct = async () => {
    if (!product) return;
    const url = window.location.href;
    const data = { title: product.name, text: `Take a look at ${product.name}`, url };
    if (typeof navigator.share === "function") {
      try {
        await navigator.share(data);
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return; // shopper closed the sheet
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      message.success("Link copied to clipboard");
    } catch {
      message.error("Could not copy the link");
    }
  };

  const currentVariantId = variant?._id || product?.variants?.[0]?._id;

  // Diamonds for the whole product plus the ones set only in the selected variant
  const variantDiamonds = useMemo(
    () =>
      loadedDiamonds && loadedDiamonds.productId === product?._id
        ? loadedDiamonds.items.filter((diamond) => diamondMatchesVariant(diamond, currentVariantId))
        : [],
    [loadedDiamonds, product?._id, currentVariantId]
  );

  const {
    cartQty,
    displayQty,
    localQty,
    handleIncrement,
    handleDecrement,
    handleAddToCart,
  } = useProductCart({
    product,
    variantId: currentVariantId,
    price,
    stock,
    currency,
    image: activeImage,
  });

  const {
    getQty: getRelatedCartQty,
    handleAddToCart: handleRelatedAddToCart,
    handleUpdateQty: handleRelatedUpdateQty,
  } = useCartQuantity({
    products: relatedProducts,
  });

  // Product-level attributes, overridden by whatever the selected variant defines (e.g. its own weight).
  const detailAttributes: Record<string, string> = { ...(product?.attributes || {}), ...(variant?.attributes || {}) };

  // Variant values win; anything the variant leaves empty falls back to the main product.
  const nutrition = variant?.nutrition?.rows?.length ? variant.nutrition : product?.nutrition?.rows?.length ? product.nutrition : null;
  const sourcing = {
    ingredients: variant?.sourcing?.ingredients || product?.sourcing?.ingredients,
    allergenAdvice: variant?.sourcing?.allergenAdvice || product?.sourcing?.allergenAdvice,
    origin: variant?.sourcing?.origin || product?.sourcing?.origin,
  };
  const hasSourcing = Boolean(sourcing.ingredients || sourcing.allergenAdvice || sourcing.origin);

  const tabsItems = [
    {
      key: "details",
      label: "Description & Details",
      content: (
        <div className={styles.tabContent}>
          <RichText
            className={styles.tabDescriptionText}
            html={
              product?.description ||
              "A handcrafted piece made with certified materials and finished by our master artisans, designed to be treasured for a lifetime."
            }
          />

          <div className={styles.attributesGrid}>
            <div className={styles.attributeCard}>
              <span className={styles.attributeKey}>Brand</span>
              <span className={styles.attributeVal}>{product?.brand || "Aqvelia"}</span>
            </div>
            <div className={styles.attributeCard}>
              <span className={styles.attributeKey}>Net Weight</span>
              <span className={styles.attributeVal}>{detailAttributes.weight || (product ? getProductWeight(product) : "Standard")}</span>
            </div>
            {Object.entries(detailAttributes).map(([k, v]) => {
              // Brand and Net Weight are the fixed cards above; comparePrice is internal.
              if (k === "comparePrice" || k === "weight" || !String(v ?? "").trim()) return null;
              return (
                <div key={k} className={styles.attributeCard}>
                  <span className={styles.attributeKey}>{k === "unit" ? "Pack" : formatLabel(k)}</span>
                  <span className={styles.attributeVal}>{k === "unit" ? formatUnit(v) : v}</span>
                </div>
              );
            })}
          </div>
        </div>
      ),
    },
    {
      key: "diamonds",
      label: variantDiamonds.length > 1 ? `Diamond Details (${variantDiamonds.length})` : "Diamond Details",
      content: (
        <div className={styles.tabContent}>
          <div className={styles.diamondList}>
            {variantDiamonds.map((diamond) => (
              <article key={diamond._id} className={styles.diamondCard}>
                {diamond.images?.length > 0 && (
                  <div className={styles.diamondMedia}>
                    <button
                      type="button"
                      className={styles.diamondMainImage}
                      onClick={() => setDiamondLightbox({ images: diamond.images, index: 0, title: diamond.name })}
                      aria-label={`View photos of ${diamond.name}`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={diamond.images[0]} alt={diamond.name} loading="lazy" decoding="async" />
                    </button>
                    {diamond.images.length > 1 && (
                      <div className={styles.diamondThumbs}>
                        {diamond.images.slice(1, 5).map((src, index) => (
                          <button
                            key={src}
                            type="button"
                            className={styles.diamondThumb}
                            onClick={() => setDiamondLightbox({ images: diamond.images, index: index + 1, title: diamond.name })}
                            aria-label={`View photo ${index + 2} of ${diamond.name}`}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={src} alt="" loading="lazy" decoding="async" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                <div className={styles.diamondBody}>
                  <div className={styles.diamondHeading}>
                    <h4 className={styles.structuredTitle}>{diamond.name}</h4>
                    {diamond.origin && <span className={styles.diamondBadge}>{DIAMOND_ORIGIN_LABELS[diamond.origin]}</span>}
                  </div>
                  {diamondSpecLine(diamond) && <p className={styles.diamondSpecLine}>{diamondSpecLine(diamond)}</p>}
                  {diamond.description && <p className={styles.diamondDescription}>{diamond.description}</p>}
                  <div className={styles.attributesGrid}>
                    {diamondSpecRows(diamond).map(([key, value]) => (
                      <div key={key} className={styles.attributeCard}>
                        <span className={styles.attributeKey}>{key}</span>
                        <span className={styles.attributeVal}>{value}</span>
                      </div>
                    ))}
                  </div>
                  {isWebLink(diamond.certificateUrl) && (
                    <a href={diamond.certificateUrl} target="_blank" rel="noopener noreferrer" className={styles.diamondCertLink}>
                      View certificate <ArrowRightIcon size={13} aria-hidden="true" />
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      ),
    },
    {
      key: "specs",
      label: "Specifications",
      content: (
        <div className={styles.tabContent}>
          <SpecList
            title="Metal & Craft Details"
            items={[
              { label: "Material", value: product?.attributes?.material || "18K Solid Gold" },
              { label: "Purity", value: product?.attributes?.purity || "750 (18KT)" },
              { label: "Gemstone", value: product?.attributes?.gemstone || "Natural Certified Diamond" },
              { label: "Gross Weight", value: product?.attributes?.weight },
              { label: "Certification", value: "BIS Hallmarked & IGI / SGL Certified", wide: true },
            ]}
          />
        </div>
      ),
    },
    {
      key: "shipping",
      label: "Shipping & Returns",
      content: (
        <div className={styles.tabContent}>
          <div className={styles.structuredInfoBox}>
            <h4 className={styles.structuredTitle}>Complimentary Insured Delivery</h4>
            <p style={{ margin: "0 0 12px 0", color: "#55504A", lineHeight: 1.6 }}>
              Every AQVELIA piece is packaged in a tamper-evident luxury gift box and dispatched via fully insured courier service.
            </p>
            <ul style={{ margin: 0, paddingLeft: "20px", color: "#55504A", lineHeight: 1.6 }}>
              <li>Dispatched within 24-48 hours with door-to-door GPS tracking.</li>
              <li>30-Day 100% money back return policy for unworn items.</li>
              <li>Complimentary lifetime cleaning and annual prong inspection.</li>
            </ul>
          </div>
        </div>
      ),
    },
    {
      key: "reviews",
      label: reviewsSummary.count > 0 ? `Reviews (${reviewsSummary.count})` : "Reviews (0)",
      content: product ? (
        <ProductReviews
          productId={product._id}
          onReviewsChange={handleReviewsChange}
        />
      ) : null,
    },
  ];

  const visibleTabs = tabsItems.filter((tab) =>
    tab.key === "ingredients" ? hasSourcing : tab.key === "nutrition" ? Boolean(nutrition) : tab.key === "diamonds" ? variantDiamonds.length > 0 : true
  );
  // Picking an option without diamonds hides that tab, so fall back to the first one.
  const currentTabKey = visibleTabs.some((tab) => tab.key === activeTabKey) ? activeTabKey : visibleTabs[0]?.key;

  if (loading) {
    return (
      <StoreLayout>
        <Container>
          <div className={styles.container}>
            <Skeleton width="220px" height="20px" />
            <div className={styles.heroLayout}>
              <Skeleton height="460px" variant="rectangular" style={{ borderRadius: "20px" }} />
              <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                <Skeleton width="25%" height="16px" />
                <Skeleton width="85%" height="36px" />
                <Skeleton width="40%" height="28px" />
                <Skeleton height="50px" variant="rectangular" style={{ borderRadius: "10px" }} />
                <Skeleton height="100px" variant="rectangular" style={{ borderRadius: "14px" }} />
              </div>
            </div>
          </div>
        </Container>
      </StoreLayout>
    );
  }

  if (error || !product) {
    return (
      <StoreLayout>
        <Container>
          <div style={{ padding: "80px 0" }}>
            <EmptyState
              title="Product not found"
              description={error || "The requested product does not exist or has been removed from our collection."}
              action={
                <Link href="/products" className={styles.addToBasketBtn} style={{ textDecoration: "none" }}>
                  Return to Shop All
                </Link>
              }
            />
          </div>
        </Container>
      </StoreLayout>
    );
  }

  return (
    <StoreLayout>
      <Container>
        <div className={styles.container}>
          {/* 2. PRODUCT HERO */}
          <section className={styles.heroLayout} aria-label="Product Overview">
            {/* LEFT: Product image / gallery */}
            <div className={styles.gallerySection}>
              <ProductGallery
                images={galleryImages}
                alt={product.name}
                selectedIndex={selectedImageIndex}
                onSelect={setSelectedImageIndex}
                onOpen={() => setIsLightboxOpen(true)}
              >
              {hasDiscount && (
                <div className={styles.floatingDiscountBadge}>
                  -{discountPercent}% OFF
                </div>
              )}

              <button
                type="button"
                className={`${styles.floatingWishlistBtn} ${isWishlisted ? styles.wishlisted : ""}`}
                onClick={(e) => {
                  e.stopPropagation();
                  if (!isAuthenticated) {
                    router.push("/login");
                    return;
                  }
                  toggleWishlist(product._id);
                }}
                aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
              >
                <HeartIcon size={20} filled={isWishlisted} />
              </button>

              <button
                type="button"
                className={styles.floatingShareBtn}
                onClick={(e) => {
                  e.stopPropagation();
                  void shareProduct();
                }}
                aria-label="Share this product"
                title="Share"
              >
                <ShareIcon size={18} />
              </button>

              <button
                type="button"
                className={styles.floatingExpandBtn}
                onClick={(e) => {
                  e.stopPropagation();
                  setIsLightboxOpen(true);
                }}
                aria-label="Expand image"
                title="Click to view full preview"
              >
                <ExpandIcon size={18} />
              </button>
              </ProductGallery>
            </div>

            {/* RIGHT: Product information and purchase controls */}
            <div className={styles.infoSection}>
              <div className={styles.brandLabel}>
                {product.brand || "AQVELIA"}
              </div>

              <h1 className={styles.productTitle}>{productTitle}</h1>

              {/* RATING */}
              <div className={styles.ratingRow}>
                {reviewsSummary.count > 0 ? (
                  <>
                    <Rating score={reviewsSummary.average} maxScore={5} size="sm" showScore={false} />
                    <span className={styles.ratingScore}>
                      {reviewsSummary.average.toFixed(1)}
                    </span>
                    <a
                      href="#reviews"
                      className={styles.reviewCount}
                      onClick={(e) => {
                        e.preventDefault();
                        setActiveTabKey("reviews");
                        const el = document.getElementById("reviews");
                        el?.scrollIntoView({ behavior: "smooth" });
                      }}
                    >
                      ({reviewsSummary.count} {reviewsSummary.count === 1 ? "review" : "reviews"})
                    </a>
                  </>
                ) : (
                  <>
                    <Rating score={0} maxScore={5} size="sm" showScore={false} />
                    <span className={styles.noReviewsLabel}>No reviews yet</span>
                    <a
                      href="#reviews"
                      className={styles.writeFirstReviewLink}
                      onClick={(e) => {
                        e.preventDefault();
                        setActiveTabKey("reviews");
                        const el = document.getElementById("reviews");
                        el?.scrollIntoView({ behavior: "smooth" });
                      }}
                    >
                      Be the first to review
                    </a>
                  </>
                )}
              </div>

              {/* PRICE */}
              <div className={styles.priceRow}>
                <span className={styles.currentPrice}>
                  {formatDisplayPrice(price, currency)}
                </span>
                {hasDiscount && (
                  <span className={styles.comparePrice}>
                    {formatDisplayPrice(comparePrice!, currency)}
                  </span>
                )}
                {hasDiscount && (
                  <span className={styles.saveBadge}>
                    Save {formatDisplayPrice(savingsAmount, currency)}
                  </span>
                )}
                <span className={styles.taxNote}>(Incl. VAT)</span>
              </div>

              {/* EXTRA OFFERS for this product / its category */}
              {applicableOffers.length > 0 && (
                <ul className={styles.offerList} aria-label="Offers on this product">
                  {applicableOffers.map((offer) => (
                    <li key={offer._id} className={styles.offerItem}>
                      <span className={styles.offerItemTag}>{offerShortLabel(offer, currency)}</span>
                      <span>{localizeMoneyText(offer.description, currency)}</span>
                    </li>
                  ))}
                </ul>
              )}

              {/* OPTION / SIZE SELECTION */}
              {variants.length > 1 && (
                <div className={styles.variantBlock}>
                  <div className={styles.variantLabelRow}>
                    <span className={styles.variantTitle}>Select Size / Option:</span>
                    {variant && (
                      <span className={styles.selectedVariantText}>
                        Selected: {variantLabels[variants.indexOf(variant)] ?? formatVariantOptionLabel(variant, 0)}
                      </span>
                    )}
                  </div>
                  {canGroupVariants(variants) ? (
                    <VariantSelector
                      variants={variants}
                      selected={variant}
                      formatPrice={(amount) => formatDisplayPrice(amount, currency)}
                      sizeGuide={detectSizeGuide(product.name, category?.name)}
                      onSelect={(v) => {
                        if (v._id) setManualVariantId(v._id);
                        if (v.attributes) setSelections(v.attributes);
                        setSelectedImageIndex(0);
                      }}
                    />
                  ) : (
                  <div className={styles.variantOptions} role="radiogroup">
                    {variants.map((v, i) => {
                      const isSelected =
                        variant?._id === v._id ||
                        manualVariantId === v._id ||
                        (!manualVariantId && defaultVariant?._id === v._id);
                      const inStock = v.stock > 0;
                      const label = variantLabels[i];

                      return (
                        <button
                          key={v._id || i}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          className={`${styles.variantPill} ${isSelected ? styles.active : ""
                            } ${!inStock ? styles.outOfStock : ""}`}
                          onClick={() => {
                            if (v._id) setManualVariantId(v._id);
                            if (v.attributes) setSelections(v.attributes);
                            setSelectedImageIndex(0);
                          }}
                          disabled={!inStock}
                        >
                          {label} {!inStock ? "(Out of stock)" : ""}
                        </button>
                      );
                    })}
                  </div>
                  )}
                </div>
              )}

              {/* DIAMONDS set in the selected option */}
              {variantDiamonds.length > 0 && (
                <button
                  type="button"
                  className={styles.diamondSummary}
                  onClick={() => {
                    setActiveTabKey("diamonds");
                    document.getElementById("reviews")?.scrollIntoView({ behavior: "smooth" });
                  }}
                >
                  <DiamondIcon size={15} aria-hidden="true" />
                  <span>
                    {variantDiamonds.map((diamond) => diamondSpecLine(diamond) || diamond.name).join(" + ")}
                  </span>
                  <span className={styles.diamondSummaryLink}>Diamond details</span>
                </button>
              )}

              {stock > 0 && stock <= LOW_STOCK_THRESHOLD && (
                <p className={styles.lowStockHint}>Only {stock} left in stock — order soon</p>
              )}

              {/* SIZE / LENGTH PICKER: ring & necklace listings with no size variant */}
              {(() => {
                const guide = detectSizeGuide(product.name, category?.name);
                if (!guide || optionKeys.some((key) => isGuideKey(guide, key))) return null;
                return (
                  <div className={styles.variantBlock}>
                    <SizeSelector
                      guide={guide}
                      value={pickedGuideSize}
                      onChange={setPickedGuideSize}
                      options={guide.pickerValues.map((size) => ({ value: size, label: size }))}
                    />
                  </div>
                );
              })()}

              {/* QUANTITY & ADD TO CART & BUY NOW */}
              <div className={styles.purchaseActionRow}>
                <div className={styles.stepperContainer} role="group" aria-label="Product quantity">
                  <button
                    type="button"
                    className={styles.stepperBtn}
                    onClick={handleDecrement}
                    disabled={(cartQty === 0 && localQty <= 1) || isOutOfStock}
                    aria-label={cartQty === 1 ? "Remove from cart" : "Decrease quantity"}
                    title={cartQty === 1 ? "Remove from cart" : "Decrease quantity"}
                  >
                    <MinusIcon size={16} />
                  </button>
                  <span className={styles.stepperValue}>
                    {displayQty}
                  </span>
                  <button
                    type="button"
                    className={styles.stepperBtn}
                    onClick={handleIncrement}
                    disabled={(cartQty > 0 ? cartQty >= stock : localQty >= stock) || isOutOfStock}
                    aria-label="Increase quantity"
                    title="Increase quantity"
                  >
                    <PlusIcon size={16} />
                  </button>
                </div>

                <button
                  type="button"
                  className={`${styles.addToBasketBtn} ${cartQty > 0 ? styles.inBasketBtn : ""}`}
                  onClick={() => handleAddToCart()}
                  disabled={isOutOfStock}
                  aria-label={cartQty > 0 ? `In cart (${cartQty}) - click to add one more` : "Add to Cart"}
                >
                  <ShoppingBagIcon size={18} />
                  <span>
                    {isOutOfStock
                      ? "Out of Stock"
                      : cartQty > 0
                      ? `In Cart (${cartQty})`
                      : "Add to Cart"}
                  </span>
                </button>

                {!isOutOfStock && (
                  <button
                    type="button"
                    className={styles.buyNowBtn}
                    onClick={async () => {
                      await handleAddToCart();
                      router.push("/cart");
                    }}
                  >
                    Buy Now
                  </button>
                )}
              </div>

              {cartQty > 0 && (
                <div className={styles.inBasketNotice}>
                  <CheckIcon size={14} />
                  <span>Item in your cart ({cartQty})</span>
                  <Link href="/cart" className={styles.viewBasketLink}>
                    View Cart &rarr;
                  </Link>
                </div>
              )}

              {/* AQVELIA ASSURES YOU: icon badges */}
              <div className={styles.assure}>
                <h3 className={styles.assureTitle}>AQVELIA assures you</h3>
                <ul className={styles.assureList}>
                  {[
                    { icon: <DiamondIcon size={22} />, title: "Certified Jewellery", text: "Hallmarked gold & certified diamonds" },
                    { icon: <TruckIcon size={22} />, title: "Insured Shipping", text: "Free express delivery" },
                    { icon: <RefreshCwIcon size={22} />, title: "30-Day Easy Returns", text: "Money back or exchange" },
                    { icon: <ShieldCheckIcon size={22} />, title: "Lifetime Care", text: "Free annual polishing" },
                  ].map((item) => (
                    <li key={item.title} className={styles.assureItem}>
                      <span className={styles.assureIcon} aria-hidden="true">{item.icon}</span>
                      <span className={styles.assureLabel}>{item.title}</span>
                      <span className={styles.assureText}>{item.text}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          {/* 3. PRODUCT DETAILS TABS */}
          <section className={styles.tabsContainer} id="reviews" aria-label="Product Information Tabs">
            <Tabs
              items={visibleTabs}
              activeKey={currentTabKey}
              onChange={setActiveTabKey}
            />
          </section>

          {/* 4. YOU MIGHT ALSO LIKE (Static 4-product grid with View All button) */}
          {relatedProducts.length > 0 && (
            <section className={styles.relatedSection} aria-label="Explore">
              <div className={styles.relatedHeader}>
                <div className={styles.relatedTitleGroup}>
                  <h2 className={styles.relatedTitle}>Explore</h2>
                  <p className={styles.relatedSubtitle}>More fresh picks from this category</p>
                </div>
                <Link
                  href={category ? `/category/${category.slug}` : "/products"}
                  className={styles.viewAllBtn}
                >
                  <span>View All</span>
                  <ArrowRightIcon size={15} aria-hidden="true" />
                </Link>
              </div>

              <div className={styles.relatedGrid}>
                {relatedProducts.slice(0, 4).map((p) => {
                  const relatedComparePrice =
                    getMrpComparePrice(p) ??
                    (p.attributes?.comparePrice ? Number(p.attributes.comparePrice) : undefined);

                  return (
                    <ProductCard
                      key={p._id}
                      id={p._id}
                      name={p.name}
                      {...variantCardProps(p)}
                      comparePrice={relatedComparePrice}
                      currency={currency}
                      image={getGroceryProductImage(p)}
                      images={getProductImages(p)}
                      brand={p.brand}
                      weight={productSpecLine(p)}
                      
                      isWishlisted={wishlistedIds.includes(p._id)}
                      cartQty={getRelatedCartQty(p._id)}
                      onAddToCart={handleRelatedAddToCart}
                      onUpdateQty={handleRelatedUpdateQty}
                      onToggleWishlist={toggleWishlist}
                    />
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </Container>
      {product && (
        <ProductImageLightbox
          isOpen={isLightboxOpen}
          onClose={() => setIsLightboxOpen(false)}
          images={galleryImages}
          initialIndex={selectedImageIndex}
          title={product.name}
        />
      )}
      {diamondLightbox && (
        <ProductImageLightbox
          isOpen
          onClose={() => setDiamondLightbox(null)}
          images={diamondLightbox.images}
          initialIndex={diamondLightbox.index}
          title={diamondLightbox.title}
        />
      )}
    </StoreLayout>
  );
}
