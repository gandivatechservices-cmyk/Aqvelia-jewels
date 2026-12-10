"use client";

import { useEffect, useState } from "react";
import { DEFAULT_HEADER_SETTINGS, settingsService, type HeaderSettings } from "../utility/services/settings";

// One fetch per page load, shared by every header component that reads these settings.
let headerPromise: Promise<HeaderSettings> | null = null;
let resolvedHeader: HeaderSettings | null = null;

/** Call after the header is saved so components mounted afterwards don't read the stale cached value. */
export function updateHeaderSettingsCache(header: HeaderSettings) {
  resolvedHeader = header;
  headerPromise = Promise.resolve(header);
}

/** The storefront header content (announcement, links, logo, search, basket label); the stock header until it has loaded. */
export function useHeaderSettings(): HeaderSettings {
  const [header, setHeader] = useState(resolvedHeader ?? DEFAULT_HEADER_SETTINGS);

  useEffect(() => {
    let active = true;
    headerPromise ??= settingsService.getHeaderSettings().then((value) => (resolvedHeader = value));
    headerPromise.then((value) => {
      if (active) setHeader(value);
    });
    return () => {
      active = false;
    };
  }, []);

  return header;
}
