import type { ReactNode } from "react";
import { aliasMetadata } from "lib/seo";

export const metadata = aliasMetadata("/terms");

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
