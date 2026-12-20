"use client";

import type { ReactNode } from "react";
import { TruckIcon, ShieldCheckIcon, RefreshCwIcon, DiamondIcon } from "../../icons";
import { useDeliverySettings } from "../../../hooks/useDeliverySettings";
import { useDisplayCurrency } from "../../../hooks/useDisplayCurrency";
import styles from "./ServiceBenefits.module.css";

export type ServiceBenefit = {
  icon: ReactNode;
  title: string;
  subtitle: string;
};

export type ServiceBenefitsProps = {
  /** Replace the default store benefits with your own list. */
  items?: ServiceBenefit[];
  className?: string;
};

/** Trust strip: free shipping, returns, certification, secure payment. Cards on every screen size. */
export function ServiceBenefits({ items, className = "" }: ServiceBenefitsProps) {
  const delivery = useDeliverySettings();
  // Subscribing re-renders this strip when the shopper picks another currency (or the rates arrive).
  const { formatDisplayPrice } = useDisplayCurrency();
  // The store's free-delivery threshold, shown in the shopper's chosen currency; no amount until it is known.
  const freeDeliveryFrom =
    delivery && delivery.currency && delivery.freeDeliveryThreshold > 0
      ? formatDisplayPrice(delivery.freeDeliveryThreshold, delivery.currency)
      : null;

  const benefits: ServiceBenefit[] = items ?? [
    {
      icon: <TruckIcon size={22} />,
      title: "Free Shipping",
      subtitle: freeDeliveryFrom ? `On orders above ${freeDeliveryFrom}` : "On qualifying orders",
    },
    { icon: <RefreshCwIcon size={22} />, title: "30 Days Easy Return", subtitle: "Hassle free returns" },
    { icon: <DiamondIcon size={22} />, title: "Certified Jewellery", subtitle: "100% authentic" },
    { icon: <ShieldCheckIcon size={22} />, title: "Secure Payments", subtitle: "Multiple options" },
  ];

  return (
    <section className={`${styles.wrapper} ${className}`} aria-label="Store benefits and guarantees">
      <ul className={styles.grid}>
        {benefits.map((item) => (
          <li key={item.title} className={styles.item}>
            <span className={styles.icon} aria-hidden="true">
              {item.icon}
            </span>
            <span className={styles.content}>
              <span className={styles.title}>{item.title}</span>
              <span className={styles.subtitle}>{item.subtitle}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
