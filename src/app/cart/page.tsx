"use client";

import { useEffect, useMemo, useState, useRef, Suspense, useCallback, memo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { StoreLayout } from "../../components/StoreLayout";
import { Container } from "../../components/layout/Container";
import { BasketLineItem, BasketLineItemSkeleton } from "../../components/common/BasketLineItem";
import { TopContentCard } from "../../components/common/TopContentCard";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { Skeleton } from "../../components/ui/Skeleton";
import { IMAGES } from "../../constants/images";
import {
  ArrowRightIcon,
  ArrowLeftIcon,
  LockIcon,
  TrashIcon,
  CartIcon,
  PriceTagIcon,
  SparklesIcon,
  TruckIcon,
  ShieldCheckIcon,
  DiamondIcon,
} from "../../components/icons";
import { useAuth, useCart, useDeliverySettings, useStoreCurrency } from "hooks";
import { offersService, type Coupon } from "../../utility/services/offers";
import { findBestItemOffer, estimateItemComparePrice } from "../../utility/activeOffers";
import { formatPrice, formatPriceCompact } from "../../utility/formatMoney";
import { formatDisplayPrice } from "../../lib/currency/displayCurrencyStore";
import { localizeMoneyText } from "../../lib/currency/moneyText";
import { useDisplayCurrency } from "../../hooks/useDisplayCurrency";
import type { CartItem } from "../../store/slices/cartSlice";
import styles from "./cart.module.css";

/* -------------------------------------------------------------------------- */
/* Subcomponents: Memoized for Targeted, Surgical Re-rendering                */
/* -------------------------------------------------------------------------- */

const CartLoadingSkeleton = memo(function CartLoadingSkeleton() {
  return (
    <div className={styles.loadingWrapper}>
      <div className={styles.leftColumn}>
        <div className={styles.itemsCard}>
          <div className={styles.itemsCardHeader}>
            <Skeleton width="130px" height="20px" style={{ borderRadius: "4px" }} />
            <Skeleton width="55px" height="22px" style={{ borderRadius: "9999px" }} />
          </div>
          <div className={styles.itemsList}>
            <BasketLineItemSkeleton />
            <BasketLineItemSkeleton />
          </div>
        </div>
      </div>
      <div className={styles.summaryCard}>
        <div className={styles.summaryCardHeader}>
          <Skeleton width="130px" height="22px" style={{ borderRadius: "4px" }} />
          <Skeleton width="50px" height="20px" style={{ borderRadius: "9999px" }} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <Skeleton width="70px" height="16px" style={{ borderRadius: "4px" }} />
            <Skeleton width="60px" height="16px" style={{ borderRadius: "4px" }} />
          </div>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <Skeleton width="60px" height="16px" style={{ borderRadius: "4px" }} />
            <Skeleton width="45px" height="16px" style={{ borderRadius: "4px" }} />
          </div>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <Skeleton width="85px" height="16px" style={{ borderRadius: "4px" }} />
            <Skeleton width="65px" height="16px" style={{ borderRadius: "4px" }} />
          </div>
        </div>
        <div style={{ borderTop: "1.5px solid #E9E2D8", paddingTop: "14px", display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <Skeleton width="60px" height="20px" style={{ borderRadius: "4px" }} />
          <Skeleton width="90px" height="26px" style={{ borderRadius: "4px" }} />
        </div>
        <Skeleton width="100%" height="46px" style={{ borderRadius: "6px", marginTop: "8px" }} />
        <Skeleton width="100%" height="42px" style={{ borderRadius: "6px" }} />
      </div>
    </div>
  );
});


interface CartItemsListProps {
  items: CartItem[];
  comparePriceByKey: Map<string, number>;
  totalItems: number;
  currency: string;
  onUpdateQty: (key: string, qty: number) => void;
  onRemove: (key: string) => void;
}

const CartItemsList = memo(function CartItemsList({
  items,
  comparePriceByKey,
  totalItems,
  currency,
  onUpdateQty,
  onRemove,
}: CartItemsListProps) {
  const delivery = useDeliverySettings();
  // The free-shipping amount is the store's own threshold, in the store currency; no amount is shown until both are known.
  const freeShippingNote =
    delivery && delivery.currency && delivery.freeDeliveryThreshold > 0
      ? `On orders above ${formatPriceCompact(delivery.freeDeliveryThreshold, delivery.currency)}`
      : "On qualifying orders";

  return (
    <div className={styles.leftColumn}>
      <div className={styles.itemsCard}>
        <div className={styles.itemsCardHeader}>
          <span className={styles.itemsCardTitle}>Items in your cart</span>
          <span className={styles.itemsCardCount}>
            {totalItems} {totalItems === 1 ? "item" : "items"}
          </span>
        </div>

        <div className={styles.itemsList}>
          {items.map((item) => (
            <BasketLineItem
              key={item.key}
              keyId={item.key}
              productId={item.productId}
              name={item.name}
              price={item.price}
              comparePrice={comparePriceByKey.get(item.key)}
              qty={item.qty}
              variantLabel={item.variantLabel}
              image={item.image}
              currency={currency}
              onUpdateQty={onUpdateQty}
              onRemove={onRemove}
            />
          ))}
        </div>
      </div>

      {/* TRUST BENEFITS STRIP BENEATH ITEMS */}
      <div className={styles.cartTrustRow}>
        <div className={styles.cartTrustItem}>
          <TruckIcon size={20} className={styles.cartTrustIcon} />
          <div>
            <span className={styles.cartTrustTitle}>Free Shipping</span>
            <span className={styles.cartTrustSub}>{freeShippingNote}</span>
          </div>
        </div>
        <div className={styles.cartTrustItem}>
          <ShieldCheckIcon size={20} className={styles.cartTrustIcon} />
          <div>
            <span className={styles.cartTrustTitle}>Secure Payments</span>
            <span className={styles.cartTrustSub}>100% Safe &amp; Encrypted</span>
          </div>
        </div>
      </div>

      {/* STILL DECIDING? SAVE CART CARD */}
      <div className={styles.stillDecidingCard}>
        <div className={styles.stillDecidingContent}>
          <span className={styles.stillDecidingEyebrow}>LUXURY GIFTING</span>
          <h3 className={styles.stillDecidingTitle}>Still Deciding? Save your cart for later</h3>
          <p className={styles.stillDecidingSub}>
            Take your time. We hold your bespoke selections so you never lose your dream piece.
          </p>
        </div>
        <div className={styles.stillDecidingAction}>
          <DiamondIcon size={36} color="#A77B3F" />
        </div>
      </div>
    </div>
  );
});

interface CartOrderSummaryProps {
  totalItems: number;
  mrpTotal: number;
  totalPrice: number;
  mrpSavings: number;
  discountAmount: number;
  grandTotal: number;
  currency: string;
  appliedOfferLabel: string;
  onProceed: () => void;
  onContinue: () => void;
}

const CartPriceRow = memo(function CartPriceRow({
  label,
  value,
  isDiscount = false,
  title,
}: {
  label: React.ReactNode;
  value: string;
  isDiscount?: boolean;
  title?: string;
}) {
  return (
    <div className={`${styles.priceBreakdownRow} ${isDiscount ? styles.discountRow : ""}`} title={title}>
      <span className={styles.priceBreakdownLabel}>{label}</span>
      <span className={styles.priceBreakdownValue}>{value}</span>
    </div>
  );
});

const CartOrderSummary = memo(function CartOrderSummary({
  totalItems,
  mrpTotal,
  totalPrice,
  mrpSavings,
  discountAmount,
  grandTotal,
  currency,
  appliedOfferLabel,
  onProceed,
  onContinue,
}: CartOrderSummaryProps) {
  const totalSavings = mrpSavings + discountAmount;
  const hasSavings = totalSavings > 0;
  const { isConverting, displayCurrency } = useDisplayCurrency(); // re-renders when the shopper changes currency

  return (
    <div className={styles.summaryCard}>
      <div className={styles.summaryCardHeader}>
        <h2 className={styles.summaryCardTitle}>Order Summary</h2>
        <span className={styles.summaryItemCount}>
          {totalItems} {totalItems === 1 ? "item" : "items"}
        </span>
      </div>

      <div className={styles.priceBreakdown}>
        {mrpTotal > totalPrice && (
          <CartPriceRow
            label="Original Value"
            value={formatDisplayPrice(mrpTotal, currency)}
          />
        )}

        <CartPriceRow
          label="Subtotal"
          value={formatDisplayPrice(totalPrice, currency)}
        />

        <CartPriceRow
          label="Shipping"
          value="FREE"
        />

        {mrpSavings > 0 && (
          <CartPriceRow
            label={
              <>
                <PriceTagIcon size={13} /> Promotional Savings
              </>
            }
            value={`-${formatDisplayPrice(mrpSavings, currency)}`}
            isDiscount
          />
        )}

        {discountAmount > 0 && (
          <CartPriceRow
            label={
              <>
                <PriceTagIcon size={13} /> Applied Coupon
              </>
            }
            value={`-${formatDisplayPrice(discountAmount, currency)}`}
            isDiscount
            title={localizeMoneyText(appliedOfferLabel)}
          />
        )}

        {discountAmount > 0 && appliedOfferLabel && (
          <div className={styles.offerNameRow}>{localizeMoneyText(appliedOfferLabel)}</div>
        )}
      </div>

      {hasSavings && (
        <div className={styles.savingsBanner}>
          <SparklesIcon size={16} />
          <span>
            You&apos;re saving <strong>{formatDisplayPrice(totalSavings, currency)}</strong> on this order!
          </span>
        </div>
      )}

      <div className={styles.totalRow}>
        <div className={styles.totalLabelGroup}>
          <span className={styles.totalLabel}>Total</span>
          <span className={styles.vatNote}>Includes all applicable taxes</span>
        </div>
        <span className={styles.totalPrice}>{formatDisplayPrice(grandTotal, currency)}</span>
      </div>
      {isConverting && (
        <p className={styles.vatNote} style={{ margin: "6px 0 0" }}>
          Shown in {displayCurrency} using today&apos;s exchange rate. You will pay in {displayCurrency} at checkout; the exact amount is shown in the payment window.
        </p>
      )}

      <div className={styles.actionButtons}>
        <button
          type="button"
          className={styles.proceedCheckoutBtn}
          onClick={onProceed}
          id="cart-proceed-checkout-btn"
        >
          <span>Proceed to Checkout</span>
          <ArrowRightIcon size={16} />
        </button>

        <button
          type="button"
          className={styles.continueShoppingBtn}
          onClick={onContinue}
          id="cart-continue-shopping-btn"
        >
          <span>Continue Shopping</span>
        </button>
      </div>

      <div className={styles.secureCheckoutNote}>
        <LockIcon size={14} />
        <span>256-bit SSL encrypted secure checkout</span>
      </div>
    </div>
  );
});


/* -------------------------------------------------------------------------- */
/* Main Cart Content Component                                                */
/* -------------------------------------------------------------------------- */

function CartContent() {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const {
    items,
    totalItems,
    totalPrice,
    loading,
    hydrated,
    loadCart,
    updateQty,
    removeItem,
    clear,
    couponCode,
    couponResult,
    evaluateOffers,
  } = useCart();

  const storeCurrency = useStoreCurrency();
  const [mounted, setMounted] = useState(false);
  const [itemLevelOffers, setItemLevelOffers] = useState<Coupon[]>([]);
  const hasLoadedRef = useRef(false);

  const handleUpdateQty = useCallback(
    (key: string, qty: number) => {
      updateQty(key, qty);
    },
    [updateQty]
  );

  const handleRemoveItem = useCallback(
    (key: string) => {
      removeItem(key);
    },
    [removeItem]
  );

  const handleClear = useCallback(() => {
    clear();
  }, [clear]);

  const handleProceed = useCallback(() => {
    router.push("/checkout");
  }, [router]);

  const handleContinue = useCallback(() => {
    router.push("/products");
  }, [router]);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isAuthenticated && !hasLoadedRef.current) {
      hasLoadedRef.current = true;
      loadCart();
    }
  }, [isAuthenticated, loadCart]);

  useEffect(() => {
    if (items.length > 0 && isAuthenticated) {
      void evaluateOffers();
    }
  }, [items, isAuthenticated, evaluateOffers]);

  const domainIdsKey = useMemo(
    () => [...new Set(items.map((i) => i.domainId))].sort().join(","),
    [items]
  );

  useEffect(() => {
    const domainIds = domainIdsKey ? domainIdsKey.split(",") : [];
    if (domainIds.length === 0) {
      setItemLevelOffers([]);
      return;
    }
    let isCancelled = false;
    Promise.all(domainIds.map((domainId) => offersService.listActive(domainId).catch(() => [])))
      .then((byDomain) => {
        if (!isCancelled) {
          setItemLevelOffers(byDomain.flat());
        }
      })
      .catch(() => {
        if (!isCancelled) {
          setItemLevelOffers([]);
        }
      });
    return () => {
      isCancelled = true;
    };
  }, [domainIdsKey]);

  // Catalog prices are in the store currency; a basket line saved by an older version may carry a stale one.
  const currency = storeCurrency || items[0]?.currency || "";
  const discountAmount = couponResult?.valid ? couponResult.discountAmount : 0;
  const grandTotal = Math.max(0, totalPrice - discountAmount);

  const isInitialLoading = !mounted || (!hydrated && items.length === 0) || (loading && items.length === 0);

  const comparePriceByKey = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of items) {
      const itemOffer = findBestItemOffer(itemLevelOffers, {
        productId: item.productId,
        variantId: item.variantId,
        domainId: item.domainId,
        unitPrice: item.price,
      });
      const comparePrice =
        item.mrp && item.mrp > item.price
          ? item.mrp
          : itemOffer
            ? estimateItemComparePrice(item.price, itemOffer)
            : undefined;
      if (comparePrice) map.set(item.key, comparePrice);
    }
    return map;
  }, [items, itemLevelOffers]);

  const mrpTotal = useMemo(
    () =>
      items.reduce(
        (sum, item) => sum + (comparePriceByKey.get(item.key) ?? item.price) * item.qty,
        0
      ),
    [items, comparePriceByKey]
  );

  const mrpSavings = useMemo(() => Math.max(0, mrpTotal - totalPrice), [mrpTotal, totalPrice]);

  const appliedOfferLabel = useMemo(() => {
    if (!couponResult?.valid) return "";
    if (couponCode && couponCode !== "AUTO_OFFER") return couponCode;
    return couponResult.coupon?.description ?? "";
  }, [couponResult, couponCode]);

  return (
    <StoreLayout>
      <div className={styles.pageContainer}>
        <TopContentCard
          eyebrow="SHOPPING BAG"
          title="Your Shopping Cart"
          subtitle="Review your selected handcrafted jewelry before proceeding to checkout."
          image={IMAGES.jewelry.luxuryTrust}
          imageAlt="Luxury jewelry shopping cart"
          breadcrumbs={[
            { label: "Home", href: "/" },
            { label: "Cart" },
          ]}
          badge={
            !isInitialLoading && items.length > 0 ? (
              <span className={styles.countBadge}>
                {totalItems} {totalItems === 1 ? "item" : "items"}
              </span>
            ) : undefined
          }
          actions={
            !isInitialLoading && items.length > 0 ? (
              <Button
                variant="ghost"
                size="sm"
                pill
                leftIcon={<TrashIcon size={14} />}
                onClick={handleClear}
                className={styles.clearBasketBtn}
                title="Remove all items from cart"
              >
                Clear entire cart
              </Button>
            ) : undefined
          }
          ariaLabel="Your Shopping Cart"
        />

        <Container>
          {isInitialLoading ? (
            <CartLoadingSkeleton />
          ) : items.length === 0 ? (
            <EmptyState preset="cart" />
          ) : (
            <div className={styles.layout}>
              <CartItemsList
                items={items}
                comparePriceByKey={comparePriceByKey}
                totalItems={totalItems}
                currency={currency}
                onUpdateQty={handleUpdateQty}
                onRemove={handleRemoveItem}
              />

              <CartOrderSummary
                totalItems={totalItems}
                mrpTotal={mrpTotal}
                totalPrice={totalPrice}
                mrpSavings={mrpSavings}
                discountAmount={discountAmount}
                grandTotal={grandTotal}
                currency={currency}
                appliedOfferLabel={appliedOfferLabel}
                onProceed={handleProceed}
                onContinue={handleContinue}
              />
            </div>
          )}
        </Container>
      </div>
    </StoreLayout>
  );
}

export default function CartPage() {
  return (
    <Suspense
      fallback={
        <StoreLayout>
          <Container>
            <CartLoadingSkeleton />
          </Container>
        </StoreLayout>
      }
    >
      <CartContent />
    </Suspense>
  );
}
