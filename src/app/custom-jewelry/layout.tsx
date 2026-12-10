import type { ReactNode } from "react";
import { aliasMetadata } from "lib/seo";

export const metadata = aliasMetadata("/custom-jewellery");

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
