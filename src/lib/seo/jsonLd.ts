import type { Category, Product } from "utility/services/catalog";
import { LOGO_PATH, LOGO_SIZE, SITE_NAME, SITE_URL, absoluteUrl, toSnippet } from "./config";

export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${SITE_URL}/#organization`,
        name: SITE_NAME,
        url: SITE_URL,
        logo: { "@type": "ImageObject", url: `${SITE_URL}${LOGO_PATH}`, width: LOGO_SIZE, height: LOGO_SIZE },
        image: `${SITE_URL}${LOGO_PATH}`,
        email: "support@aqveliajewels.com",
        contactPoint: {
          "@type": "ContactPoint",
          contactType: "customer support",
          email: "support@aqveliajewels.com",
          url: `${SITE_URL}/contact`,
        },
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: SITE_NAME,
        publisher: { "@id": `${SITE_URL}/#organization` },
        potentialAction: {
          "@type": "SearchAction",
          target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/search?q={search_term_string}` },
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };
}

export function categoryJsonLd(category: Category) {
  const url = absoluteUrl(`/category/${encodeURIComponent(category.slug)}`);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: category.name,
        description: toSnippet(category.description, 300) || undefined,
        url,
        image: category.imageUrl || undefined,
        isPartOf: { "@id": `${SITE_URL}/#website` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
          { "@type": "ListItem", position: 2, name: category.name, item: url },
        ],
      },
    ],
  };
}

export function productJsonLd(product: Product, currency: string, category?: Category) {
  const variantPrices = product.variants?.map((v) => v.price).filter((p) => p > 0) ?? [];
  const price = variantPrices.length ? Math.min(...variantPrices) : product.basePrice;
  const inStock = product.variants?.length ? product.variants.some((v) => v.stock > 0) : true;
  const productUrl = absoluteUrl(`/products/${encodeURIComponent(product._id)}`);

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Product",
        name: product.name,
        description: toSnippet(product.description, 500) || undefined,
        image: product.images?.length ? product.images : undefined,
        sku: product.variants?.[0]?.sku || product._id,
        brand: product.brand ? { "@type": "Brand", name: product.brand } : undefined,
        category: category?.name,
        // Without a known store currency an offer would carry an empty priceCurrency (invalid), so leave it out.
        offers: currency
          ? {
              "@type": "Offer",
              url: productUrl,
              price: Number(price).toFixed(2),
              priceCurrency: currency,
              availability: inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
              itemCondition: "https://schema.org/NewCondition",
            }
          : undefined,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
          ...(category
            ? [
                {
                  "@type": "ListItem",
                  position: 2,
                  name: category.name,
                  item: absoluteUrl(`/category/${encodeURIComponent(category.slug)}`),
                },
              ]
            : []),
          { "@type": "ListItem", position: category ? 3 : 2, name: product.name },
        ],
      },
    ],
  };
}
