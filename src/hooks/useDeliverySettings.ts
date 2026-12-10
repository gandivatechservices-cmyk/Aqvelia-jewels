"use client";

import { useEffect, useState } from "react";
import { settingsService, type DeliverySettings } from "../utility/services/settings";

// One fetch per page load, shared by every component that asks for the delivery settings.
let deliveryPromise: Promise<DeliverySettings | null> | null = null;
let resolvedDelivery: DeliverySettings | null = null;

/** Forget what was fetched — call when the store currency changes, so the amounts are read again in it. */
export function resetDeliverySettingsCache() {
  deliveryPromise = null;
  resolvedDelivery = null;
}

function loadDelivery(): Promise<DeliverySettings | null> {
  deliveryPromise ??= settingsService
    .loadDeliverySettings()
    .then((value) => (resolvedDelivery = value))
    .catch(() => {
      // Don't cache a failure (the next component to mount tries again) and don't invent an amount.
      deliveryPromise = null;
      return null;
    });
  return deliveryPromise;
}

/**
 * The store's delivery rules (free-delivery threshold, fee, message), in the store currency. Null until they
 * have loaded — and stays null if they could not be read, so callers fall back to wording without an amount.
 */
export function useDeliverySettings(): DeliverySettings | null {
  const [settings, setSettings] = useState<DeliverySettings | null>(resolvedDelivery);

  useEffect(() => {
    let active = true;
    loadDelivery().then((value) => {
      if (active) setSettings(value);
    });
    return () => {
      active = false;
    };
  }, []);

  return settings;
}
