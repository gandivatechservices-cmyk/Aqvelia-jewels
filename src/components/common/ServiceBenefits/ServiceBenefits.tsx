"use client";

import { TruckIcon, ShieldCheckIcon, RefreshCwIcon, DiamondIcon } from "../../icons";
import { useDeliverySettings } from "../../../hooks/useDeliverySettings";
import { formatPriceCompact } from "../../../utility/formatMoney";
import styles from "./ServiceBenefits.module.css";

export function ServiceBenefits({ className = "" }: { className?: string }) {
  const delivery = useDeliverySettings();
  // The free-delivery amount is the store's own threshold, in the store currency; no amount is shown until both are known.
  const freeDeliveryFrom =
    delivery && delivery.currency && delivery.freeDeliveryThreshold > 0
      ? formatPriceCompact(delivery.freeDeliveryThreshold, delivery.currency)
      : null;

  const benefits = [
    {
      icon: <TruckIcon size={20} />,
      title: "Free Shipping",
      subtitle: freeDeliveryFrom ? `On orders above ${freeDeliveryFrom}` : "On qualifying orders",
    },
    {
      icon: <RefreshCwIcon size={20} />,
      title: "30 Days Easy Return",
      subtitle: "Hassle Free",
    },
    {
      icon: <DiamondIcon size={20} />,
      title: "Certified Jewellery",
      subtitle: "100% Authentic",
    },
    {
      icon: <ShieldCheckIcon size={20} />,
      title: "Secure Payments",
      subtitle: "Multiple Options",
    },
  ];

  return (
    <section className={`${styles.wrapper} ${className}`} aria-label="Store Benefits & Guarantees">
      <div className={styles.grid}>
        {benefits.map((item) => (
          <div key={item.title} className={styles.item}>
            <div className={styles.iconCircle} aria-hidden="true">
              {item.icon}
            </div>
            <div className={styles.content}>
              <h3 className={styles.title}>{item.title}</h3>
              <p className={styles.subtitle}>{item.subtitle}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
