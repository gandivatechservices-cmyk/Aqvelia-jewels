"use client";

import { Fragment, useState } from "react";
import Link from "next/link";
import { CloseIcon, TruckIcon, RefreshCwIcon, ShieldCheckIcon, LockIcon } from "components/icons";
import { useHeaderSettings } from "hooks";
import styles from "./TopAnnouncementBar.module.css";

export type TopAnnouncementBarProps = {
  dismissible?: boolean;
};

// Admins only type the text; the icon is picked from what it says (shipping, returns, certification, payments).
const ICON_RULES: { pattern: RegExp; icon: typeof TruckIcon; iconSize: number }[] = [
  { pattern: /ship|deliver/i, icon: TruckIcon, iconSize: 14 },
  { pattern: /return|refund|exchange/i, icon: RefreshCwIcon, iconSize: 13 },
  { pattern: /secure|payment|safe/i, icon: LockIcon, iconSize: 13 },
];

const pickIcon = (text: string) => ICON_RULES.find((rule) => rule.pattern.test(text)) ?? { icon: ShieldCheckIcon, iconSize: 14 };

export function TopAnnouncementBar({
  dismissible = false,
}: TopAnnouncementBarProps) {
  const { announcement, links } = useHeaderSettings();
  const [isVisible, setIsVisible] = useState(true);

  if (!announcement.enabled || !isVisible) return null;

  const renderTrustItems = (keyPrefix: string) => (
    <>
      {announcement.items.map((text, idx) => {
        const { icon: Icon, iconSize } = pickIcon(text);
        return (
          <span key={`${keyPrefix}-${text}-${idx}`} className={styles.itemWrapper}>
            <span className={styles.trustItem}>
              <Icon size={iconSize} className={styles.goldIcon} aria-hidden="true" />
              <span className={styles.text}>{text}</span>
            </span>
            <span className={styles.dot} aria-hidden="true">•</span>
          </span>
        );
      })}
    </>
  );

  return (
    <div className={styles.bar} role="region" aria-label="Store Trust Highlights">
      <div className={styles.inner}>
        {/* DESKTOP STATIC CENTER ROW */}
        <div className={styles.desktopTrustRow}>
          {renderTrustItems("desktop")}
        </div>

        {/* MOBILE / RESPONSIVE SINGLE LINE LIVE TICKER MARQUEE */}
        <div className={styles.mobileMarquee} aria-label="Store Trust Highlights">
          <div className={styles.marqueeTrack}>
            {renderTrustItems("track1-a")}
            {renderTrustItems("track1-b")}
          </div>
          <div className={styles.marqueeTrack} aria-hidden="true">
            {renderTrustItems("track2-a")}
            {renderTrustItems("track2-b")}
          </div>
        </div>

        {/* RIGHT QUICK LINKS (DESKTOP) */}
        <div className={styles.quickLinks}>
          {links.map((link, index) => (
            <Fragment key={`${link.label}-${index}`}>
              {index > 0 && <span className={styles.divider}>|</span>}
              <Link href={link.url} prefetch={false} className={styles.quickLink}>{link.label}</Link>
            </Fragment>
          ))}
        </div>

        {dismissible && (
          <button
            type="button"
            onClick={() => setIsVisible(false)}
            aria-label="Dismiss announcement"
            className={styles.closeBtn}
          >
            <CloseIcon size={14} />
          </button>
        )}
      </div>
    </div>
  );
}
