"use client";

import { useEffect, useState } from "react";
import { Alert, App, Button, Card, Form, Input, Skeleton, Switch, Typography } from "antd";
import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { ImageUploadList } from "components";
import { AtlasLogo, CartIcon, SearchIcon, TruckIcon } from "components/icons";
import { updateHeaderSettingsCache } from "hooks";
import { settingsService, type HeaderLink, type HeaderSettings } from "utility/services";
import { SaveBar } from "./SaveBar";
import styles from "./settings.module.css";

const MAX_LINKS = 8;
// Same rule the API enforces: a same-site path (not "//host") or a known scheme.
const SAFE_LINK_URL = /^(\/(?!\/)|https?:\/\/|mailto:|tel:)/i;

type HeaderFormValues = {
  announcement?: { enabled?: boolean; items?: string[] };
  links?: Partial<HeaderLink>[];
  logo?: Partial<HeaderSettings["logo"]>;
  search?: Partial<HeaderSettings["search"]>;
  basketLabel?: string;
};

// Trims text and fills gaps so form values always have the saved shape (for the unsaved-changes check and the payload).
const toHeaderSettings = (values: HeaderFormValues | undefined): HeaderSettings => ({
  announcement: { enabled: Boolean(values?.announcement?.enabled), items: (values?.announcement?.items ?? []).map((item) => (item ?? "").trim()) },
  links: (values?.links ?? []).map((link) => ({ label: (link?.label ?? "").trim(), url: (link?.url ?? "").trim() })),
  logo: { text: (values?.logo?.text ?? "").trim(), tagline: (values?.logo?.tagline ?? "").trim(), imageUrl: values?.logo?.imageUrl || null },
  search: { placeholder: (values?.search?.placeholder ?? "").trim(), buttonLabel: (values?.search?.buttonLabel ?? "").trim() },
  basketLabel: (values?.basketLabel ?? "").trim(),
});

/** A small copy of the storefront header that follows the form as you type. */
function HeaderPreview({ header }: { header: HeaderSettings }) {
  return (
    <div className={styles.preview} aria-label="Header preview">
      {header.announcement.enabled && (
        <div className={styles.pvBar}>
          <span className={styles.pvMessage}>
            <TruckIcon size={13} /> {header.announcement.items.filter(Boolean).join("  •  ") || "Your highlights"}
          </span>
          <span className={styles.pvLinks}>{header.links.map((link) => link.label || "…").join("  |  ")}</span>
        </div>
      )}
      <div className={styles.pvHeader}>
        <span className={styles.pvLogo}><AtlasLogo height={30} text={header.logo.text} tagline={header.logo.tagline} imageUrl={header.logo.imageUrl} /></span>
        <div className={styles.pvSearch}>
          <SearchIcon size={15} />
          <span className={styles.pvPlaceholder}>{header.search.placeholder || "Search…"}</span>
          <b className={styles.pvButton}>{header.search.buttonLabel || "Search"}</b>
        </div>
        <div className={styles.pvBasket}>
          <CartIcon size={17} />
          <span>{header.basketLabel || "Cart"}<br />£0.00</span>
        </div>
      </div>
    </div>
  );
}

export function HeaderSettingsTab() {
  const { notification } = App.useApp();
  const [form] = Form.useForm<HeaderFormValues>();
  const values = Form.useWatch([], form);
  // `saved` is what the server currently has; the form holds what's being edited.
  const [saved, setSaved] = useState<HeaderSettings | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    let active = true;
    settingsService
      .loadHeaderSettings()
      .then((header) => {
        if (active) setSaved(header);
      })
      .catch((error: unknown) => {
        if (active) setLoadError(error instanceof Error ? error.message : "Unable to load the header settings.");
      });
    return () => {
      active = false;
    };
  }, []);

  const current = values ? toHeaderSettings(values) : saved;
  const dirty = saved !== null && current !== null && JSON.stringify(current) !== JSON.stringify(saved);

  async function save(formValues: HeaderFormValues) {
    setSaving(true);
    try {
      const next = await settingsService.updateHeaderSettings(toHeaderSettings(formValues));
      setSaved(next);
      form.setFieldsValue(next);
      updateHeaderSettingsCache(next);
      notification.success({ title: "Header updated", description: "The store header now shows these changes." });
    } catch (error) {
      notification.error({ title: "Unable to update the header", description: error instanceof Error ? error.message : "Please try again." });
    } finally {
      setSaving(false);
    }
  }

  if (loadError) return <Alert type="error" showIcon title="Couldn't load the header settings" description={loadError} />;
  if (saved === null || current === null) return <Skeleton active paragraph={{ rows: 8 }} />;

  return (
    <Form form={form} layout="vertical" initialValues={saved} onFinish={save} className={styles.form} requiredMark={false}>
      <div className={styles.previewWrap}>
        <Typography.Text type="secondary" className={styles.previewLabel}>Live preview — updates as you type, not live until you save</Typography.Text>
        <HeaderPreview header={current} />
      </div>

      <div className={styles.grid2}>
        <div className={styles.stack}>
          <Card className={styles.card} variant="borderless" title="Top bar highlights">
            <Typography.Paragraph type="secondary">
              The strip above the header. Your highlights run across the middle (and scroll on mobile); your links sit on the right.
            </Typography.Paragraph>
            <Form.Item name={["announcement", "enabled"]} valuePropName="checked" label="Show the bar" extra="Turning this off hides the whole bar, including the links.">
              <Switch />
            </Form.Item>
            <Typography.Text strong>Highlights</Typography.Text>
            <Typography.Paragraph type="secondary" className={styles.sectionHint}>
              Short phrases such as “Free Shipping”. The icon is chosen from the words: shipping, returns, secure payments, otherwise a shield. Up to 8.
            </Typography.Paragraph>
            <Form.List
              name={["announcement", "items"]}
              rules={[
                {
                  validator: async (_, items?: string[]) => {
                    if (form.getFieldValue(["announcement", "enabled"]) && !(items ?? []).length) {
                      throw new Error("Add at least one highlight, or turn the bar off");
                    }
                  },
                },
              ]}
            >
              {(fields, { add, remove }, { errors }) => (
                <>
                  {fields.map(({ key, name }) => (
                    <div key={key} className={styles.itemRow}>
                      <Form.Item
                        name={name}
                        rules={[{ required: true, whitespace: true, message: "Enter the text" }, { max: 60, message: "Keep it under 60 characters" }]}
                      >
                        <Input size="large" placeholder="e.g. Free Shipping" maxLength={60} aria-label="Highlight text" />
                      </Form.Item>
                      <Button type="text" danger icon={<DeleteOutlined />} aria-label="Remove highlight" onClick={() => remove(name)} />
                    </div>
                  ))}
                  <Form.ErrorList errors={errors} />
                  {fields.length < 8 && (
                    <Button type="dashed" icon={<PlusOutlined />} onClick={() => add("")}>
                      Add highlight
                    </Button>
                  )}
                </>
              )}
            </Form.List>
          </Card>

          <Card className={styles.card} variant="borderless" title="Bar links">
            <Typography.Paragraph type="secondary">
              Shown on the right of the bar, in this order (desktop only). Use a page path like <code>/orders</code> or a full <code>https://</code> link. Up to {MAX_LINKS}.
            </Typography.Paragraph>
            <Form.List name="links">
              {(fields, { add, remove }) => (
                <>
                  {fields.map(({ key, name }) => (
                    <div key={key} className={styles.linkRow}>
                      <Form.Item
                        name={[name, "label"]}
                        className={styles.linkLabel}
                        rules={[{ required: true, whitespace: true, message: "Enter a label" }, { max: 40, message: "Keep it under 40 characters" }]}
                      >
                        <Input size="large" placeholder="Label, e.g. Help" maxLength={40} aria-label="Link label" />
                      </Form.Item>
                      <Form.Item
                        name={[name, "url"]}
                        className={styles.linkUrl}
                        rules={[
                          { required: true, whitespace: true, message: "Enter where it links to" },
                          { pattern: SAFE_LINK_URL, message: "Start with / or https://" },
                          { max: 500, message: "Too long" },
                        ]}
                      >
                        <Input size="large" placeholder="/orders or https://…" aria-label="Link address" />
                      </Form.Item>
                      <Button type="text" danger icon={<DeleteOutlined />} className={styles.linkRemove} aria-label="Remove link" onClick={() => remove(name)} />
                    </div>
                  ))}
                  {fields.length === 0 && <Typography.Paragraph type="secondary">No links — the right side of the bar stays empty.</Typography.Paragraph>}
                  {fields.length < MAX_LINKS && (
                    <Button type="dashed" icon={<PlusOutlined />} onClick={() => add({ label: "", url: "" })}>
                      Add link
                    </Button>
                  )}
                </>
              )}
            </Form.List>
          </Card>
        </div>

        <div className={styles.stack}>
          <Card className={styles.card} variant="borderless" title="Logo">
            <Typography.Paragraph type="secondary">
              Shown top-left on every store page, desktop and mobile. The footer and login pages keep the standard logo.
            </Typography.Paragraph>
            <Form.Item
              name={["logo", "text"]}
              label="Store name"
              extra="Written next to the logo image. Leave empty to show the image alone."
              dependencies={[["logo", "imageUrl"]]}
              rules={[
                { max: 60, message: "Keep it under 60 characters" },
                ({ getFieldValue }) => ({
                  validator: (_, value?: string) =>
                    value?.trim() || getFieldValue(["logo", "imageUrl"])
                      ? Promise.resolve()
                      : Promise.reject(new Error("Enter a store name or upload a logo image")),
                }),
              ]}
            >
              <Input size="large" placeholder="AQVELIA" maxLength={60} />
            </Form.Item>
            <Form.Item
              name={["logo", "tagline"]}
              label="Tagline"
              extra="The small line under the name, e.g. Timeless Elegance. Leave empty to hide it."
              rules={[{ max: 60, message: "Keep it under 60 characters" }]}
            >
              <Input size="large" placeholder="Timeless Elegance" maxLength={60} />
            </Form.Item>
            <Form.Item
              name={["logo", "imageUrl"]}
              label="Logo image"
              extra="Optional. PNG, JPG or SVG up to 5 MB; a transparent background works best. It replaces the default diamond mark — remove it to go back."
              getValueProps={(url?: string | null) => ({ value: url ? [url] : [] })}
              getValueFromEvent={(urls: string[]) => urls[urls.length - 1] ?? null}
            >
              <ImageUploadList maxCount={1} folder="branding" onUploadingChange={setUploading} />
            </Form.Item>
          </Card>

          <Card className={styles.card} variant="borderless" title="Search box">
            <Typography.Paragraph type="secondary">
              The grey hint inside the search field, and the text on its button (desktop).
            </Typography.Paragraph>
            <div className={styles.fieldPair}>
              <Form.Item
                name={["search", "placeholder"]}
                label="Hint text"
                rules={[{ required: true, whitespace: true, message: "Enter the hint text" }, { max: 100, message: "Keep it under 100 characters" }]}
              >
                <Input size="large" maxLength={100} />
              </Form.Item>
              <Form.Item
                name={["search", "buttonLabel"]}
                label="Button text"
                rules={[{ required: true, whitespace: true, message: "Enter the button text" }, { max: 30, message: "Keep it under 30 characters" }]}
              >
                <Input size="large" maxLength={30} />
              </Form.Item>
            </div>
          </Card>

          <Card className={styles.card} variant="borderless" title="Cart button">
            <Form.Item
              name="basketLabel"
              label="Label"
              extra="The word on the cart button, e.g. Cart or Bag."
              rules={[{ required: true, whitespace: true, message: "Enter the label" }, { max: 30, message: "Keep it under 30 characters" }]}
            >
              <Input size="large" maxLength={30} />
            </Form.Item>
          </Card>
        </div>
      </div>

      <SaveBar dirty={dirty} saving={saving} blocked={uploading} onReset={() => form.setFieldsValue(saved)} />
    </Form>
  );
}
