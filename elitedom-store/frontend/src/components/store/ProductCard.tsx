import { Link } from "react-router-dom";
import { ProductMedia } from "@/components/store/ProductMedia";
import type { StoreLocale } from "@/components/store/StoreHeader";
import type { Product } from "@/types/store";
type ProductCardProps = {
  product: Product;
  locale: StoreLocale;
  onCompare?: () => void;
  compared?: boolean;
  compareDisabled?: boolean;
  onQuickAdd?: (button: HTMLButtonElement) => void;
  adding?: boolean;
  busy?: boolean;
  addError?: boolean;
};
export function ProductCard({ product, locale, onCompare, compared, compareDisabled, onQuickAdd, adding, busy, addError }: ProductCardProps) {
  const ar = locale === "ar";
  const pending = product.previewOnly;
  const availability = pending
    ? ar
      ? "التوفر قيد التأكيد"
      : "Availability pending"
    : product.stockQty > 0
      ? ar
        ? "متوفر"
        : "In stock"
      : product.dropshipEnabled
        ? ar
          ? "حسب الطلب"
          : "On request"
        : ar
          ? "غير متوفر"
          : "Out of stock";
  return (
    <article className="el-v51-card" data-testid="product-card">
      <Link
        className="el-v51-card__media-link"
        to={`/products/${encodeURIComponent(product.id)}`}
        tabIndex={-1}
        aria-hidden="true"
      >
        <ProductMedia
          src={product.image}
          alt={product.name}
          locale={locale}
          className={
            product.previewOnly
              ? `el-preview-photo el-preview-photo--${product.id}`
              : ""
          }
        />
      </Link>
      <p className="el-v51-card__brand" dir="auto">{product.brand}</p>
      <h3 dir="auto">
        <Link to={`/products/${encodeURIComponent(product.id)}`}>
          {product.name}
        </Link>
      </h3>
      <strong className="el-v51-card__price" data-preview={pending ? "true" : undefined}>
        {pending
          ? ar
            ? "السعر قيد التحديد"
            : "Price pending"
          : `${new Intl.NumberFormat(ar ? "ar-EG" : "en-EG", { maximumFractionDigits: 2 }).format(product.priceEgp)} EGP`}
      </strong>
      <p className="el-v51-card__availability">{availability}</p>
      <Link
        className="el-v51-card__cta"
        to={`/products/${encodeURIComponent(product.id)}`}
      >
        {ar ? "التفاصيل" : "View product"}
      </Link>
      {onQuickAdd && (pending || product.stockQty > 0 || product.dropshipEnabled) ? <button className="el-ux-primary" type="button" disabled={busy} onClick={event => onQuickAdd(event.currentTarget)}>{adding ? (ar ? "جارٍ الإضافة…" : "Adding…") : (ar ? "أضف للسلة" : "Quick add")}</button> : null}
      {addError ? <p role="alert" className="el-v51-field-error">{ar ? "تعذرت الإضافة. تحقق من التوفر وحاول مرة أخرى." : "Could not add this item. Check availability and try again."}</p> : null}
      {onCompare ? <button className="el-ux-secondary" type="button" aria-pressed={compared} disabled={compareDisabled} onClick={onCompare}>{compared ? (ar ? "✓ تمت الإضافة للمقارنة" : "✓ Selected for comparison") : (ar ? "قارن المنتج" : "Compare")}</button> : null}
    </article>
  );
}
