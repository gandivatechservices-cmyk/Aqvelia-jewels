"use client";

import { useEffect, useState } from "react";
import { Alert, App, Card, Form, Input, InputNumber, Skeleton, Typography } from "antd";
import { settingsService, type DeliverySettings } from "utility/services";
import { SaveBar } from "./SaveBar";
import styles from "./settings.module.css";

type DeliveryForm = Pick<DeliverySettings, "freeDeliveryThreshold" | "standardDeliveryFee" | "freeDeliveryMessage" | "estimatedDays">;

const pick = (d: DeliverySettings): DeliveryForm => ({
  freeDeliveryThreshold: d.freeDeliveryThreshold,
  standardDeliveryFee: d.standardDeliveryFee,
  freeDeliveryMessage: d.freeDeliveryMessage,
  estimatedDays: d.estimatedDays,
});

const money = (symbol: string, amount: number) => `${symbol}${amount.toFixed(2)}`;

export function DeliverySettingsTab() {
  const { notification } = App.useApp();
  const [form] = Form.useForm<DeliveryForm>();
  const values = Form.useWatch([], form);
  // `saved` is what the server currently has; the form holds what's being edited.
  const [saved, setSaved] = useState<DeliveryForm | null>(null);
  const [symbol, setSymbol] = useState("£");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    settingsService
      .loadDeliverySettings()
      .then((delivery) => {
        if (!active) return;
        setSaved(pick(delivery));
        setSymbol(delivery.currencySymbol);
      })
      .catch((error: unknown) => {
        if (active) setLoadError(error instanceof Error ? error.message : "Unable to load the delivery settings.");
      });
    return () => {
      active = false;
    };
  }, []);

  const dirty =
    saved !== null &&
    values !== undefined &&
    (values.freeDeliveryThreshold !== saved.freeDeliveryThreshold ||
      values.standardDeliveryFee !== saved.standardDeliveryFee ||
      (values.freeDeliveryMessage ?? "").trim() !== saved.freeDeliveryMessage ||
      (values.estimatedDays ?? "").trim() !== saved.estimatedDays);

  async function save(formValues: DeliveryForm) {
    setSaving(true);
    try {
      const next = pick(
        await settingsService.updateDeliverySettings({
          freeDeliveryThreshold: formValues.freeDeliveryThreshold,
          standardDeliveryFee: formValues.standardDeliveryFee,
          freeDeliveryMessage: formValues.freeDeliveryMessage.trim(),
          estimatedDays: formValues.estimatedDays.trim(),
        }),
      );
      setSaved(next);
      form.setFieldsValue(next);
      notification.success({ title: "Delivery updated", description: "New orders will use these delivery charges." });
    } catch (error) {
      notification.error({ title: "Unable to update delivery", description: error instanceof Error ? error.message : "Please try again." });
    } finally {
      setSaving(false);
    }
  }

  if (loadError) return <Alert type="error" showIcon title="Couldn't load the delivery settings" description={loadError} />;
  if (saved === null) return <Skeleton active paragraph={{ rows: 6 }} />;

  const fee = values?.standardDeliveryFee ?? saved.standardDeliveryFee;
  const threshold = values?.freeDeliveryThreshold ?? saved.freeDeliveryThreshold;
  const below = Math.max(0, threshold - 0.01);

  return (
    <Form form={form} layout="vertical" initialValues={saved} onFinish={save} className={styles.form} requiredMark={false}>
      <div className={styles.split}>
        <div className={styles.stack}>
          <Card className={styles.card} variant="borderless" title="Delivery charges">
            <Typography.Paragraph type="secondary">
              What customers pay for delivery at checkout. Applies to new orders; existing orders keep what they were charged.
            </Typography.Paragraph>
            <div className={styles.fieldPair}>
              <Form.Item
                name="standardDeliveryFee"
                label="Delivery charge"
                extra="Charged when the order is below the free-delivery amount. Set 0 to make delivery always free."
                rules={[{ required: true, message: "Enter the delivery charge" }]}
              >
                <InputNumber prefix={symbol} min={0} precision={2} size="large" style={{ width: "100%" }} />
              </Form.Item>
              <Form.Item
                name="freeDeliveryThreshold"
                label="Free delivery from"
                extra="Orders at or above this subtotal ship free. A coupon with free delivery also waives the charge."
                rules={[{ required: true, message: "Enter the free-delivery amount" }]}
              >
                <InputNumber prefix={symbol} min={0} precision={2} size="large" style={{ width: "100%" }} />
              </Form.Item>
            </div>
          </Card>
          <Card className={styles.card} variant="borderless" title="Messages shown to customers">
            <Form.Item
              name="freeDeliveryMessage"
              label="Free delivery message"
              extra="Shown to customers. It's plain text, so update it yourself when you change the amount above."
              rules={[{ required: true, whitespace: true, message: "Enter the message" }, { max: 200, message: "Keep it under 200 characters" }]}
            >
              <Input size="large" maxLength={200} showCount />
            </Form.Item>
            <Form.Item
              name="estimatedDays"
              label="Estimated delivery time"
              extra="For example: 2–3 business days."
              rules={[{ required: true, whitespace: true, message: "Enter the estimate" }, { max: 60, message: "Keep it under 60 characters" }]}
            >
              <Input size="large" maxLength={60} />
            </Form.Item>
          </Card>
        </div>
        <Card className={`${styles.card} ${styles.infoCard}`} variant="borderless" title="What customers will pay">
          <ul className={styles.examples}>
            <li><span>Order of {money(symbol, below)} or less</span><strong>{fee > 0 ? money(symbol, fee) : "Free"}</strong></li>
            <li><span>Order of {money(symbol, threshold)} or more</span><strong>Free</strong></li>
            <li><span>Any order with a free-delivery coupon</span><strong>Free</strong></li>
          </ul>
          <Typography.Paragraph type="secondary" className={styles.note}>
            Updates as you type. Nothing changes for customers until you save.
          </Typography.Paragraph>
        </Card>
      </div>
      <SaveBar dirty={dirty} saving={saving} onReset={() => form.setFieldsValue(saved)} />
    </Form>
  );
}
