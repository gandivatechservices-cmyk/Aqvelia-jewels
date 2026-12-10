import type { Metadata } from "next";
import type { Catalog, Category, Product } from "utility/services/catalog";
import { SITE_NAME, toSnippet } from "./config";
import { STATIC_PAGES, type StaticPageKey } from "./routes";

export const NOT_FOUND_METADATA = (title: string): Metadata => ({
  title,
  robots: { index: false, follow: true },
});

export function staticPageMetadata(key: StaticPageKey): Metadata {
  const { title, description, path } = STATIC_PAGES[key];
  return { title, description, alternates: { canonical: path } };
}

export function productMetadata(product: Product): Metadata {
  const title = product.brand ? `${product.name} by ${product.brand}` : product.name;
  const description =
    toSnippet(product.description) ||
    `Buy ${product.name} online at ${SITE_NAME}. Certified fine jewellery with insured delivery.`;
  const image = product.images?.[0];
  const path = `/products/${encodeURIComponent(product._id)}`;

  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      title: `${title} | ${SITE_NAME}`,
      description,
      url: path,
      ...(image ? { images: [{ url: image, alt: product.name }] } : {}),
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title: `${title} | ${SITE_NAME}`,
      description,
      ...(image ? { images: [image] } : {}),
    },
  };
}

export function catalogMetadata(catalog: Catalog): Metadata {
  const description =
    toSnippet(catalog.description) ||
    `Shop the ${catalog.name} catalog online at ${SITE_NAME}. Certified fine jewellery with insured delivery.`;
  const path = `/catalogs/${encodeURIComponent(catalog._id)}`;

  return {
    title: `${catalog.name} Catalog`,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: `${catalog.name} | ${SITE_NAME}`,
      description,
      url: path,
      ...(catalog.imageUrl ? { images: [{ url: catalog.imageUrl, alt: catalog.name }] } : {}),
    },
  };
}

/** For pages that duplicate another URL (aliases): point search engines at the main one. */
export function aliasMetadata(canonicalPath: string): Metadata {
  return { alternates: { canonical: canonicalPath } };
}

export function categoryMetadata(category: Category): Metadata {
  const description =
    toSnippet(category.description) ||
    `Shop ${category.name} online at ${SITE_NAME}. Certified fine jewellery with insured delivery.`;
  const path = `/category/${encodeURIComponent(category.slug)}`;

  return {
    title: `${category.name} - Buy Online`,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: `${category.name} | ${SITE_NAME}`,
      description,
      url: path,
      ...(category.imageUrl ? { images: [{ url: category.imageUrl, alt: category.name }] } : {}),
    },
  };
}
