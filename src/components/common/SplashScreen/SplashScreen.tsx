"use client";

import { useEffect, useState } from "react";
import { homeCategories } from "utility/homeData";
import { BRAND_LOGO_ALT, BRAND_LOGO_LIGHT_SRC } from "components/icons";
import styles from "./SplashScreen.module.css";

const SEEN_KEY = "orniva-splash";
const MIN_VISIBLE_MS = 2200;
const MAX_WAIT_MS = 7000;
const EXIT_MS = 1100;

type Phase = "show" | "leaving" | "gone";

/**
 * Data the storefront needs on first paint: the collections, a small request. It is stored in memory, so the
 * home page shows it with no extra request. The big product list is deliberately not waited for here (it can
 * take several seconds and would hold the splash up); the home page loads it itself and shows skeletons meanwhile.
 */
const REQUIRED_DATA: Array<() => Promise<unknown>> = [() => homeCategories.load()];

export function SplashScreen({ brand = "Aqvelia", tagline = "Timeless Elegance" }: { brand?: string; tagline?: string }) {
  const [phase, setPhase] = useState<Phase>("show");
  const [done, setDone] = useState(0);

  useEffect(() => {
    let alive = true;
    let seen = false;
    try {
      seen = !!sessionStorage.getItem(SEEN_KEY);
    } catch {
      /* storage unavailable: show the splash */
    }

    if (seen) {
      Promise.resolve().then(() => alive && setPhase("gone"));
      return () => {
        alive = false;
      };
    }

    document.body.style.overflow = "hidden";
    const started = Date.now();

    const run = async () => {
      const tasks = REQUIRED_DATA.map((load) =>
        load()
          .catch(() => undefined)
          .finally(() => alive && setDone((n) => n + 1))
      );
      const timeout = new Promise((resolve) => setTimeout(resolve, MAX_WAIT_MS));
      await Promise.race([Promise.all(tasks), timeout]);

      const wait = Math.max(0, MIN_VISIBLE_MS - (Date.now() - started));
      await new Promise((resolve) => setTimeout(resolve, wait));
      if (!alive) return;

      setPhase("leaving");
      document.body.style.overflow = "";
      try {
        sessionStorage.setItem(SEEN_KEY, "1");
      } catch {
        /* ignore */
      }
      await new Promise((resolve) => setTimeout(resolve, EXIT_MS));
      if (alive) setPhase("gone");
    };
    run();

    return () => {
      alive = false;
      document.body.style.overflow = "";
    };
  }, []);

  if (phase === "gone") return null;

  const progress = Math.round((done / REQUIRED_DATA.length) * 100);

  return (
    <div
      className={`orniva-splash ${styles.splash} ${phase === "leaving" ? styles.leaving : ""}`}
      role="status"
      aria-live="polite"
      aria-label={`${brand} is loading`}
    >
      <div className={styles.center}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={BRAND_LOGO_LIGHT_SRC} alt={BRAND_LOGO_ALT} className={styles.logo} />

        <p className={styles.tagline}>{tagline}</p>

        <div className={styles.bar} aria-hidden="true">
          <span className={styles.barFill} style={{ width: `${Math.max(progress, 12)}%` }} />
        </div>
      </div>
    </div>
  );
}
