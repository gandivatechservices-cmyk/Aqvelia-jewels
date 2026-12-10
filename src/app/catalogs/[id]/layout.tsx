import type { Metadata } from "next";
import type { ReactNode } from "react";
import { NOT_FOUND_METADATA, catalogMetadata, seoApi } from "lib/seo";

type Props = { children: ReactNode; params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Pick<Props, "params">): Promise<Metadata> {
  const { id } = await params;
  const catalog = await seoApi.catalog(id);
  if (!catalog || !catalog.isActive) return NOT_FOUND_METADATA("Catalog not found");
  return catalogMetadata(catalog);
}

export default function Layout({ children }: Props) {
  return children;
}
