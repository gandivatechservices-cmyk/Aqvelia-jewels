"use client";

import { useState } from "react";
import Link from "next/link";
import { useFormik } from "formik";
import * as Yup from "yup";
import { StoreLayout } from "components/StoreLayout";
import { Container } from "components/layout/Container";
import { TopContentCard } from "components/common/TopContentCard";
import { FormSection, FormGrid } from "components/common/FormSection/FormSection";
import { Select } from "components/ui/Select";
import { Input } from "components/ui/Input";
import { Textarea } from "components/ui/Textarea";
import { Button } from "components/ui/Button";
import { CheckIcon, CloseIcon } from "components/icons";
import { IMAGES } from "constants/images";
import { customJewelleryService, type CustomJewelleryResponse } from "utility/services/customJewellery";
import { useCustomJewelleryOptions } from "./useCustomJewelleryOptions";
import styles from "./custom-jewellery.module.css";

const MAX_IMAGES = 5;

interface UploadedImage {
  id: string;
  name: string;
  dataUrl: string;
}

export default function CustomJewelleryPage() {
  const options = useCustomJewelleryOptions();
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [result, setResult] = useState<CustomJewelleryResponse | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const labelOf = (list: { value: string; label: string }[], value: string) => list.find((o) => o.value === value)?.label ?? "";

  const formik = useFormik({
    initialValues: {
      category: "",
      metal: "",
      stone: "",
      shape: "",
      carat: "",
      size: "",
      customMessage: "",
      fullName: "",
      email: "",
      phone: "",
    },
    validationSchema: Yup.object({
      category: Yup.string().test("category", "Please choose a category", (v) => options.categories.length === 0 || !!v),
      metal: Yup.string().test("metal", "Please choose a metal", (v) => options.metals.length === 0 || !!v),
      size: Yup.string().trim().required("Please tell us the size or dimensions"),
      customMessage: Yup.string().trim().min(15, "Please add at least 15 characters").required("Please describe your design"),
      fullName: Yup.string().trim().min(2, "Name is too short").required("Full name is required"),
      email: Yup.string().email("Enter a valid email").required("Email is required"),
      phone: Yup.string()
        .matches(/^[0-9+\s-]{7,20}$/, "Enter a valid phone number")
        .required("Phone number is required"),
    }),
    onSubmit: async (v) => {
      setSubmitError(null);
      try {
        const res = await customJewelleryService.submitRequest({
          category: labelOf(options.categories, v.category) || "Other",
          metal: v.metal || "Not specified",
          diamondType: v.stone || "No Stones",
          diamondShape: v.shape || undefined,
          diamondCarat: v.carat || undefined,
          size: v.size.trim(),
          customMessage: v.customMessage.trim(),
          referenceImages: images.map((i) => i.dataUrl),
          fullName: v.fullName.trim(),
          email: v.email.trim(),
          phone: v.phone.trim(),
        });
        setResult(res);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } catch {
        setSubmitError("We couldn't send your request. Please try again.");
      }
    },
  });

  const set = (field: keyof typeof formik.values) => (value: string) => formik.setFieldValue(field, value);
  const err = (field: keyof typeof formik.values) => (formik.touched[field] ? formik.errors[field] : undefined);

  const addImages = (files: FileList | null) => {
    if (!files) return;
    Array.from(files)
      .filter((f) => f.type.startsWith("image/"))
      .slice(0, MAX_IMAGES - images.length)
      .forEach((file) => {
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = String(reader.result || "");
          if (dataUrl) {
            setImages((prev) => (prev.length >= MAX_IMAGES ? prev : [...prev, { id: `${Date.now()}-${Math.random()}`, name: file.name, dataUrl }]));
          }
        };
        reader.readAsDataURL(file);
      });
  };

  const summary: Array<[string, string]> = [
    ["Category", labelOf(options.categories, formik.values.category)],
    ["Metal", formik.values.metal],
    ["Stone", labelOf(options.stones, formik.values.stone) || "Plain metal"],
    ...(formik.values.shape ? ([["Shape", formik.values.shape]] as Array<[string, string]>) : []),
    ...(formik.values.carat ? ([["Carat", formik.values.carat]] as Array<[string, string]>) : []),
    ["Size", formik.values.size],
    ["Reference photos", images.length ? `${images.length} added` : ""],
  ];

  return (
    <StoreLayout>
      <div className={styles.page}>
        <TopContentCard
          eyebrow="BESPOKE ATELIER"
          title="Custom Jewellery Design Studio"
          subtitle="Tell us what you imagine and our master artisans will bring it to life."
          image={IMAGES.jewelry.customPromo}
          imageAlt="Master jeweller handcrafting custom jewellery"
          breadcrumbs={[{ label: "Home", href: "/" }, { label: "Custom Jewellery" }]}
          ariaLabel="Custom Jewellery Design Studio"
        />

        <Container>
          {result ? (
            <div className={styles.success}>
              <span className={styles.successIcon}>
                <CheckIcon size={30} />
              </span>
              <h2 className={styles.successTitle}>Request received</h2>
              <p className={styles.successText}>
                Thank you, <strong>{result.details.fullName}</strong>. Our team will contact you shortly about your custom {result.details.category.toLowerCase()}.
              </p>
              <div className={styles.ref}>
                <span>Reference number</span>
                <strong>{result.referenceNumber}</strong>
              </div>
              <div>
                <Link href="/products">
                  <Button variant="outline">Continue shopping</Button>
                </Link>
              </div>
            </div>
          ) : (
            <form className={styles.layout} onSubmit={formik.handleSubmit} noValidate>
              <div className={styles.form}>
                <FormSection title="Tell us about your piece" description="Fill in the details below and our team will get back to you.">
                  <FormGrid>
                    <Select
                      label="Category *"
                      placeholder={options.loading ? "Loading…" : "Select category"}
                      options={options.categories}
                      value={formik.values.category || undefined}
                      onChange={set("category")}
                      error={err("category")}
                      disabled={options.loading}
                    />
                    <Select
                      label="Metal *"
                      placeholder={options.loading ? "Loading…" : "Select metal"}
                      options={options.metals}
                      value={formik.values.metal || undefined}
                      onChange={set("metal")}
                      error={err("metal")}
                      disabled={options.loading}
                    />
                    {options.stones.length > 0 && (
                      <Select
                        label="Diamond type"
                        placeholder="Select diamond type"
                        options={[{ value: "", label: "Plain metal (no stone)" }, ...options.stones]}
                        value={formik.values.stone}
                        onChange={(v) => {
                          set("stone")(v);
                          if (!v) {
                            set("shape")("");
                            set("carat")("");
                          }
                        }}
                      />
                    )}
                    {options.shapes.length > 0 && (
                      <Select label="Diamond shape" placeholder="Select shape" options={options.shapes} value={formik.values.shape || undefined} onChange={set("shape")} />
                    )}
                    {options.carats.length > 0 && (
                      <Select label="Carat weight" placeholder="Select carat" options={options.carats} value={formik.values.carat || undefined} onChange={set("carat")} />
                    )}
                    <Input
                      label="Size / dimensions *"
                      name="size"
                      placeholder="e.g. Ring size M, 18 inch chain"
                      value={formik.values.size}
                      onChange={formik.handleChange}
                      onBlur={formik.handleBlur}
                      error={err("size")}
                    />
                  </FormGrid>

                  <Textarea
                    label="Describe your design *"
                    name="customMessage"
                    rows={4}
                    placeholder="Style, inspiration, engraving, occasion, budget or deadline…"
                    value={formik.values.customMessage}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    error={err("customMessage")}
                  />

                  <div>
                    <span className={styles.fieldLabel}>Reference photos (optional, up to {MAX_IMAGES})</span>
                    <div className={styles.photoGrid}>
                      {images.map((img) => (
                        <div key={img.id} className={styles.photo}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={img.dataUrl} alt={img.name} />
                          <button type="button" aria-label={`Remove ${img.name}`} onClick={() => setImages((p) => p.filter((i) => i.id !== img.id))}>
                            <CloseIcon size={12} />
                          </button>
                        </div>
                      ))}
                      {images.length < MAX_IMAGES && (
                        <label className={styles.addPhoto}>
                          <span>+</span>
                          <small>Add photo</small>
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            hidden
                            onChange={(e) => {
                              addImages(e.target.files);
                              e.target.value = "";
                            }}
                          />
                        </label>
                      )}
                    </div>
                  </div>
                </FormSection>

                <FormSection title="Your contact details">
                  <FormGrid>
                    <Input label="Full name *" name="fullName" autoComplete="name" value={formik.values.fullName} onChange={formik.handleChange} onBlur={formik.handleBlur} error={err("fullName")} />
                    <Input label="Phone / WhatsApp *" name="phone" type="tel" autoComplete="tel" placeholder="+91 97232 60109" value={formik.values.phone} onChange={formik.handleChange} onBlur={formik.handleBlur} error={err("phone")} />
                    <Input label="Email *" name="email" type="email" autoComplete="email" value={formik.values.email} onChange={formik.handleChange} onBlur={formik.handleBlur} error={err("email")} />
                  </FormGrid>
                  {submitError && (
                    <p className={styles.submitError} role="alert">
                      {submitError}
                    </p>
                  )}
                  <Button type="submit" size="lg" fullWidth isLoading={formik.isSubmitting}>
                    Submit request
                  </Button>
                </FormSection>
              </div>

              <aside className={styles.summary} aria-label="Request summary">
                <h3 className={styles.summaryTitle}>Your request</h3>
                <dl>
                  {summary.map(([label, value]) => (
                    <div key={label} className={styles.summaryRow}>
                      <dt>{label}</dt>
                      <dd className={value ? "" : styles.pending}>{value || "—"}</dd>
                    </div>
                  ))}
                </dl>
              </aside>
            </form>
          )}
        </Container>
      </div>
    </StoreLayout>
  );
}
