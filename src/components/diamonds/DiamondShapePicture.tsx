"use client";

import { useState } from "react";
import { DiamondShapeIcon } from "./DiamondShapeIcon";

/** The shape's photo (set in Admin → Diamond Shapes) when there is one and it loads; otherwise its line drawing. */
export function DiamondShapePicture({ shape, src, size, className }: { shape: string; src?: string; size: number; className?: string }) {
  // Remember which photo failed, so a different photo is still tried.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!src || failedSrc === src) {
    return <DiamondShapeIcon shape={shape} size={size} className={className} />;
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      className={className}
      // Multiply blends the photo's white background into the cream section behind it.
      style={{ objectFit: "contain", mixBlendMode: "multiply" }}
      loading="lazy"
      decoding="async"
      onError={() => setFailedSrc(src)}
    />
  );
}
