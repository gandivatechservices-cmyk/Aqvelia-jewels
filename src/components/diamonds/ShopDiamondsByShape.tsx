"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "components/ui/Button";
import { ArrowRightIcon } from "../icons";
import { DiamondShapePicture } from "./DiamondShapePicture";
import { ShapeStrip } from "./ShapeStrip";
import { StoneTypeTabs } from "./StoneTypeTabs";
import { stoneShapes, stoneTabs, stoneTabTitle, useDiamondShapeDetails, useStoreAttributeCounts } from "./useDiamondShopData";
import styles from "./DiamondSections.module.css";

/**
 * Shop diamond jewellery by stone shape. Tapping a shape only changes the preview card above it;
 * the "Shop {shape}" button in that card is what opens the products.
 */
export function ShopDiamondsByShape({ title = "Shop Diamonds by Shape" }: { title?: string }) {
  const router = useRouter();
  const { counts } = useStoreAttributeCounts();
  const tabs = stoneTabs(counts);
  const shapeDetails = useDiamondShapeDetails();
  const shapes = stoneShapes(counts, shapeDetails, { includeAll: true });
  const [selectedTab, setSelectedTab] = useState<string | null>(null);
  const [pointed, setPointed] = useState<string | null>(null);

  const activeTab = tabs.find((tab) => tab.value === selectedTab) ?? tabs[0];
  const current = shapes.find((shape) => shape.value === pointed) ?? shapes[0];
  if (!activeTab || !current) return null;

  const typeTitle = stoneTabTitle(activeTab.label);
  const shopHref = (shape: string) => `/products?stone=${encodeURIComponent(activeTab.value)}&shape=${encodeURIComponent(shape)}`;

  return (
    <section className={styles.section} aria-label={title}>
      <h2 className={styles.title}>{title}</h2>
      <StoneTypeTabs tabs={tabs} value={activeTab.value} onChange={setSelectedTab} label="Diamond type" />

      <div className={styles.shapeSection}>
        <div className={styles.shapePreview} aria-live="polite">
          <DiamondShapePicture key={current.value} shape={current.label} src={current.imageUrl} size={150} className={styles.shapePreviewIcon} />
          <div className={styles.shapePreviewBody}>
            <h3 className={styles.shapePreviewTitle}>
              {current.label} {typeTitle} Jewellery
            </h3>
            <p className={styles.shapePreviewText}>
              {current.description ?? `Discover our ${current.label.toLowerCase()} diamond pieces, chosen for their beauty and brilliance.`}
            </p>
            {current.count > 0 ? (
              <Button variant="outline" rightIcon={<ArrowRightIcon size={14} aria-hidden="true" />} onClick={() => router.push(shopHref(current.value))}>
                Shop {current.label}
              </Button>
            ) : (
              // No piece uses this shape yet: say so instead of opening an empty page.
              <Button variant="outline" disabled>
                Coming soon
              </Button>
            )}
          </div>
        </div>

        <ShapeStrip shapes={shapes} selected={current.value} onSelect={setPointed} />
      </div>
    </section>
  );
}
