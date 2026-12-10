import { RING_SIZE_PAGE, RING_SIZE_ROUTE } from "../../constants/ringSize";
import { NECKLACE_LENGTH_PAGE, NECKLACE_LENGTH_ROUTE } from "../../constants/necklaceLength";
/** Private or transactional routes that must never be indexed. Used by robots.ts and next.config.ts. */
export { NOINDEX_ROUTES } from "./noindexRoutes.mjs";

export type StaticPageKey = "about" | "contact" | "blog" | "reviews" | "manufacturing" | "custom-jewellery" | "products" | "categories" | "catalogs" | "brands" | "recipes" | "terms" | "refund-policy" | "ring-size-guide" | "necklace-length-guide";

type StaticPage = {
  title: string;
  description: string;
  path: string;
  changeFrequency: "daily" | "weekly" | "monthly" | "yearly";
  priority: number;
};

/** Title, description and sitemap settings for every public page that has no dynamic data. */
export const STATIC_PAGES: Record<StaticPageKey, StaticPage> = {
  about: {
    title: "About Us",
    description:
      "Learn the story behind AQVELIA: our craftsmanship, certified diamonds and commitment to timeless fine jewellery.",
    path: "/about",
    changeFrequency: "monthly",
    priority: 0.6,
  },
  contact: {
    title: "Contact Us",
    description:
      "Get in touch with AQVELIA for order help, jewellery advice, bespoke enquiries and customer support.",
    path: "/contact",
    changeFrequency: "yearly",
    priority: 0.6,
  },
  blog: {
    title: "Jewellery Journal",
    description:
      "Guides, trends and care tips from AQVELIA: choosing engagement rings, diamond care, gold vs diamond and more.",
    path: "/blog",
    changeFrequency: "weekly",
    priority: 0.5,
  },
  reviews: {
    title: "Customer Reviews",
    description: "Read genuine customer reviews of AQVELIA fine jewellery, diamonds and service.",
    path: "/reviews",
    changeFrequency: "daily",
    priority: 0.5,
  },
  manufacturing: {
    title: "Our Manufacturing & Craftsmanship",
    description:
      "See how AQVELIA designs, casts, sets and certifies every piece of fine jewellery with master artisans.",
    path: "/manufacturing",
    changeFrequency: "monthly",
    priority: 0.5,
  },
  "custom-jewellery": {
    title: "Custom Jewellery Design Studio",
    description:
      "Bring your dream jewellery piece to life. Choose your precious metal, certified diamond and sizing, and work with our master artisans.",
    path: "/custom-jewellery",
    changeFrequency: "monthly",
    priority: 0.7,
  },
  products: {
    title: "All Products",
    description:
      "Shop the full Aqvelia range: certified diamond rings, gold necklaces, earrings, bracelets and bespoke fine jewellery.",
    path: "/products",
    changeFrequency: "daily",
    priority: 0.9,
  },
  categories: {
    title: "Shop by Category",
    description:
      "Browse all jewellery collections at Aqvelia: rings, necklaces, earrings, bracelets, bangles and pendants.",
    path: "/categories",
    changeFrequency: "weekly",
    priority: 0.8,
  },
  catalogs: {
    title: "Catalogs",
    description: "Browse every Aqvelia catalog and shop the full range.",
    path: "/catalogs",
    changeFrequency: "weekly",
    priority: 0.7,
  },
  brands: {
    title: "Shop by Brand",
    description:
      "Explore the jewellery brands and ateliers available at Aqvelia.",
    path: "/brands",
    changeFrequency: "weekly",
    priority: 0.6,
  },
  recipes: {
    title: "Care & Styling Ideas",
    description:
      "Jewellery care tips and styling ideas from Aqvelia.",
    path: "/recipes",
    changeFrequency: "weekly",
    priority: 0.5,
  },
  terms: {
    title: "Terms & Conditions",
    description:
      "Read the Aqvelia terms and conditions covering ordering, delivery and customer accounts.",
    path: "/terms",
    changeFrequency: "yearly",
    priority: 0.2,
  },
  "refund-policy": {
    title: "Refund & Return Policy",
    description:
      "Learn how returns and refunds work at Aqvelia, including eligibility, timeframes and inspection of your jewellery.",
    path: "/refund-policy",
    changeFrequency: "yearly",
    priority: 0.2,
  },
  "ring-size-guide": {
    title: RING_SIZE_PAGE.seo.title,
    description: RING_SIZE_PAGE.seo.description,
    path: RING_SIZE_ROUTE,
    changeFrequency: "yearly",
    priority: 0.4,
  },
  "necklace-length-guide": {
    title: NECKLACE_LENGTH_PAGE.seo.title,
    description: NECKLACE_LENGTH_PAGE.seo.description,
    path: NECKLACE_LENGTH_ROUTE,
    changeFrequency: "yearly",
    priority: 0.4,
  },
};
