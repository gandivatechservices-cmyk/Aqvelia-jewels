import type { MetadataRoute } from "next";
import { SITE_DESCRIPTION, SITE_NAME } from "lib/seo";

/** Lets phones and browsers "install" the store and shows the Aqvelia logo as its app icon. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE_NAME} Jewels`,
    short_name: SITE_NAME,
    description: SITE_DESCRIPTION,
    start_url: "/",
    display: "standalone",
    background_color: "#FAF8F4",
    theme_color: "#A77B3F",
    icons: [
      { src: "/icon.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
