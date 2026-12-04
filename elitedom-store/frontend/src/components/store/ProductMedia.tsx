import { useState } from "react";
export function ProductMedia({
  src,
  alt,
  locale,
  className = "",
  eager = false,
}: {
  src?: string;
  alt: string;
  locale: "en" | "ar";
  className?: string;
  eager?: boolean;
}) {
  const [failedSource, setFailedSource] = useState<string>();
  return (
    <div className={`el-product-media ${className}`}>
      {src && failedSource !== src ? (
        <img
          src={src}
          alt={alt}
          width="236"
          height="156"
          decoding="async"
          loading={eager ? "eager" : "lazy"}
          fetchPriority={eager ? "high" : undefined}
          onError={() => setFailedSource(src)}
        />
      ) : (
        <span role="img" aria-label={alt}>
          {locale === "ar" ? "الصورة غير متاحة" : "Image unavailable"}
        </span>
      )}
    </div>
  );
}
