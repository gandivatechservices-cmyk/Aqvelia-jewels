"use client";

import { useEffect, useState } from "react";
import { Alert, App, Card, Form, Select, Skeleton, Typography } from "antd";
import { updateStoreCurrencyCache } from "hooks";
import { settingsService } from "utility/services";
import { SaveBar } from "./SaveBar";
import styles from "./settings.module.css";

const currencyOptions = [
  { value: "GBP", label: "GBP — British Pound (£)" },
  { value: "USD", label: "USD — US Dollar ($)" },
  { value: "INR", label: "INR — Indian Rupee (₹)" },
];

export function GeneralSettingsTab() {
  const { notification } = App.useApp();
  // `saved` is what the server currently has; `selected` is what's in the dropdown.
  const [saved, setSaved] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    settingsService
      .loadCurrency()
      .then((currency) => {
        if (!active) return;
        setSaved(currency);
        setSelected(currency);
      })
      .catch((error: unknown) => {
        if (active) setLoadError(error instanceof Error ? error.message : "Unable to load the store currency.");
      });
    return () => {
      active = false;
    };
  }, []);

  async function save() {
    if (!selected) return;
    setSaving(true);
    try {
      const currency = await settingsService.setCurrency(selected);
      setSaved(currency);
      setSelected(currency);
      updateStoreCurrencyCache(currency);
      notification.success({ title: "Currency updated", description: `This store now transacts in ${currency}.` });
    } catch (error) {
      notification.error({ title: "Unable to update currency", description: error instanceof Error ? error.message : "Please try again." });
    } finally {
      setSaving(false);
    }
  }

  if (loadError) return <Alert type="error" showIcon title="Couldn't load the store settings" description={loadError} />;
  if (saved === null) return <Skeleton active paragraph={{ rows: 4 }} />;

  return (
    <Form layout="vertical" onFinish={save} className={styles.form} requiredMark={false}>
      <div className={styles.split}>
        <Card className={styles.card} variant="borderless" title="Currency">
          <Typography.Paragraph type="secondary">
            The currency your customers see prices in, pay in and get charged in.
          </Typography.Paragraph>
          <Form.Item label="Store currency">
            <Select value={selected} onChange={setSelected} options={currencyOptions} size="large" />
          </Form.Item>
        </Card>
        <Card className={`${styles.card} ${styles.infoCard}`} variant="borderless" title="Good to know">
          <ul className={styles.tips}>
            <li>Orders already placed keep the currency they were placed in.</li>
            <li>Delivery amounts (charge and free-delivery limit) are in this currency.</li>
            <li>After changing it, check the delivery amounts on the Delivery tab.</li>
          </ul>
        </Card>
      </div>
      <SaveBar dirty={selected !== saved} saving={saving} onReset={() => setSelected(saved)} />
    </Form>
  );
}
