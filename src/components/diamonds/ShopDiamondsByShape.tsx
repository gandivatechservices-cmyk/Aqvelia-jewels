"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "components/ui/Button";
import { ArrowRightIcon } from "../icons";
import { DiamondShapePicture } from "./DiamondShapePicture";
import { StoneTypeTabs } from "./StoneTypeTabs";
import { stoneShapes, stoneTabs, stoneTabTitle, useDiamondShapeDetails, useStoreAttributeCounts } from "./useDiamondShopData";
import styles from "./DiamondSections.module.css";

/** Shop diamond jewellery by stone shape, with a large preview of the shape being pointed at. */
export function ShopDiamondsByShape({ title = "Shop Diamonds by Shape" }: { title?: string }) {
  const router = useRouter();
  const { counts } = useStoreAttributeCounts();
  const tabs = stoneTabs(counts);
  const shapeDetails = useDiamondShapeDetails();
  const shapes = stoneShapes(counts, shapeDetails);
  const [selectedTab, setSelectedTab] = useState<string | null>(null);
  const [pointed, setPointed] = useState<string | null>(null);

  const activeTab = tabs.find((tab) => tab.value === selectedTab) ?? tabs[0];
  const current = shapes.find((shape) => shape.value === pointed) ?? shapes[0];
  if (!activeTab || !current) return null;

  const typeTitle = stoneTabTitle(activeTab.label);
  const shopHref = (shape: string) => `/products?stone=${encodeURIComponent(activeTab.value)}&shape=${encodeURIComponent(shape)}`;

  return (
    <section className={`${styles.section} ${styles.shapeSection}`} aria-label={title}>
      <div className={styles.shapeIntro}>
        <h2 className={styles.title}>{title}</h2>
        <StoneTypeTabs tabs={tabs} value={activeTab.value} onChange={setSelectedTab} label="Diamond type" />

        <div className={styles.shapePreview} aria-live="polite">
          <DiamondShapePicture key={current.value} shape={current.label} src={current.imageUrl} size={150} className={styles.shapePreviewIcon} />
          <div>
            <h3 className={styles.shapePreviewTitle}>
              {current.label} {typeTitle} Jewellery
            </h3>
            <p className={styles.shapePreviewText}>
              {current.description ?? `Discover our ${current.label.toLowerCase()} diamond pieces, chosen for their beauty and brilliance.`}
            </p>
            <Button variant="outline" rightIcon={<ArrowRightIcon size={14} aria-hidden="true" />} onClick={() => router.push(shopHref(current.value))}>
              Shop {current.label}
            </Button>
          </div>
        </div>
      </div>

      <ul className={styles.shapeGrid}>
        {shapes.map((shape) => (
          <li key={shape.value}>
            <Link
              href={shopHref(shape.value)}
              prefetch={false}
              className={`${styles.shapeCard} ${shape.value === current.value ? styles.shapeCardActive : ""}`}
              onMouseEnter={() => setPointed(shape.value)}
              onFocus={() => setPointed(shape.value)}
            >
              <DiamondShapePicture shape={shape.label} src={shape.imageUrl} size={56} />
              <span className={styles.shapeName}>{shape.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
