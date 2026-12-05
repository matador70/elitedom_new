import { useStoreSeo } from "@/lib/store-seo";
import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ProductMedia } from "@/components/store/ProductMedia";
import { StoreFooter } from "@/components/store/StoreFooter";
import { StoreHeader } from "@/components/store/StoreHeader";
import { StoreIcon } from "@/components/store/StoreIcon";
import { useStoreLocale } from "@/hooks/useStoreLocale";
import { addRemoteCartItem } from "@/lib/api";
import { restoreSession } from "@/lib/auth-session";
import { fetchRichProduct } from "@/lib/catalog-api";
import { getGuestCartSessionId } from "@/lib/guest-cart";
import { purchasableQuantityLimit } from "@/lib/commerce-rules";
import { changePreviewCart, readPreviewCart } from "@/lib/preview-cart";
import { clientEnv } from "@/lib/env";
import { PREVIEW_PRODUCTS } from "@/lib/preview-catalog";
import type { Product } from "@/types/store";
export function ProductDetailPage() {
  const { productId = "" } = useParams();
  const [locale, setLocale] = useStoreLocale();
  const [state, setState] = useState<{
    status: "loading" | "ready" | "missing" | "error";
    product?: Product; requestKey?: string;
  }>({ status: "loading" });
  const [retry, setRetry] = useState(0);
  const [selected, setSelected] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [cartState, setCartState] = useState<
    "idle" | "adding" | "added" | "error"
  >("idle");
  const adding = useRef(false);
  const ar = locale === "ar";
  const requestKey = `${productId}:${locale}`;
  useEffect(() => {
    let active = true;
    fetchRichProduct(productId, locale)
      .then((product) => {
        if (active) {
          setState(
            product ? { status: "ready", product, requestKey } : { status: "missing", requestKey },
          );
          setSelected(0);
          setQuantity(1);
          setCartState("idle");
        }
      })
      .catch(() => {
        if (active) setState({ status: "error", requestKey });
      });
    return () => {
      active = false;
    };
  }, [productId, locale, retry, requestKey]);
  const previewProduct = clientEnv.staticPreview ? PREVIEW_PRODUCTS.find(item => item.id === productId) : undefined;
  const currentState = clientEnv.staticPreview ? { status: previewProduct ? "ready" : "missing" } : state.requestKey === requestKey ? state : { status: "loading" };
  const product = clientEnv.staticPreview ? previewProduct : state.requestKey === requestKey ? state.product : undefined;
  const demo = Boolean(clientEnv.staticPreview && product?.previewOnly);
  useStoreSeo(`/products/${encodeURIComponent(productId)}`, product?.name || (ar ? "المنتج" : "Product"), product?.description);
  const canPurchase = Boolean(
    product &&
    (demo ||
      (!product.previewOnly &&
        product.priceEgp > 0 &&
        (product.stockQty > 0 || product.dropshipEnabled))),
  );
  const maximum = demo
    ? 100
    : product
      ? purchasableQuantityLimit(product.stockQty, product.dropshipEnabled)
      : 1;
  async function addToCart() {
    if (!product || !canPurchase || adding.current) return;
    adding.current = true;
    setCartState("adding");
    try {
      if (demo) {
        const current =
          readPreviewCart().find((item) => item.product.id === product.id)
            ?.quantity ?? 0;
        changePreviewCart(product.id, current + quantity);
      } else {
        const session = await restoreSession();
        await addRemoteCartItem(
          { productId: product.id, quantity },
          session ? undefined : getGuestCartSessionId(),
          session ?? undefined,
        );
        window.dispatchEvent(new CustomEvent("elitedom:cart-updated"));
      }
      setCartState("added");
    } catch {
      setCartState("error");
    } finally {
      adding.current = false;
    }
  }
  const availability = product?.previewOnly
    ? ar
      ? "التوفر والسعر قيد المراجعة قبل البيع"
      : "Price and stock require verification before sale"
    : product && product.stockQty > 0
      ? ar
        ? "متوفر"
        : "In stock"
      : product?.dropshipEnabled
        ? ar
          ? "متاح حسب الطلب"
          : "Available on request"
        : ar
          ? "غير متوفر حاليًا"
          : "Out of stock";
  return (
    <div className="el-v51-page">
      <div className="el-storefront__shell">
        <StoreHeader locale={locale} onLocaleChange={setLocale} />
        <main id="store-main" tabIndex={-1} className="el-v51-main">
          {currentState.status === "loading" ? (
            <p role="status">{ar ? "جارٍ تحميل المنتج…" : "Loading product…"}</p>
          ) : null}
          {currentState.status === "missing" || currentState.status === "error" ? (
            <section className="el-v51-panel el-v51-state">
              <h1>
                {currentState.status === "missing"
                  ? ar
                    ? "المنتج غير متاح"
                    : "Product unavailable"
                  : ar
                    ? "تعذر تحميل المنتج"
                    : "Could not load product"}
              </h1>
              {currentState.status === "error" ? (
                <button
                  className="el-v51-button"
                  onClick={() => {
                    setState({ status: "loading" });
                    setRetry((value) => value + 1);
                  }}
                  type="button"
                >
                  {ar ? "حاول مجددًا" : "Retry"}
                </button>
              ) : null}
              <Link to="/catalog">
                {ar ? "الرجوع للمنتجات" : "Back to products"}
              </Link>
            </section>
          ) : null}
          {product ? (
            <>
              <nav
                className="el-v51-breadcrumb"
                aria-label={ar ? "مسار المنتج" : "Product breadcrumb"}
              >
                <Link to="/">{ar ? "الرئيسية" : "Home"}</Link> /{" "}
                <Link
                  to={`/catalog?category=${encodeURIComponent(product.category)}`}
                >
                  {product.categoryName}
                </Link>
              </nav>
              <section className="el-v51-product">
                <div>
                  <ProductMedia
                    eager
                    key={product.gallery[selected] ?? product.image}
                    src={product.gallery[selected] ?? product.image}
                    alt={product.name}
                    locale={locale}
                    className={
                      product.previewOnly
                        ? "el-preview-photo el-preview-photo--" + product.id
                        : ""
                    }
                  />
                  {product.gallery.length > 1 ? (
                    <div className="el-v51-thumbnails">
                      <p aria-live="polite">{selected + 1} / {product.gallery.length}</p>
                      {product.gallery.map((src, index) => (
                        <button
                          key={src}
                          type="button"
                          aria-label={`${ar ? "صورة المنتج" : "Product image"} ${index + 1}`}
                          aria-pressed={index === selected}
                          onClick={() => setSelected(index)}
                        >
                          <img src={src} alt="" width="64" height="64" />
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
                <div className="el-v51-panel el-v51-purchase">
                  <p className="el-v51-eyebrow" dir="auto">
                    {product.brand}
                  </p>
                  <h1 dir="auto">{product.name}</h1>
                  <p dir="auto">{product.description}</p>
                  <div className="el-v51-price">
                    <strong>
                      {product.previewOnly
                        ? ar
                          ? "السعر قيد التحديد"
                          : "Price pending"
                        : `${new Intl.NumberFormat(ar ? "ar-EG" : "en-EG", { maximumFractionDigits: 2 }).format(product.priceEgp)} EGP`}
                    </strong>
                    <p>{availability}</p>
                  </div>
                  <div className="el-v51-quantity-row">
                    <label htmlFor="product-quantity">
                      {ar ? "الكمية" : "Quantity"}
                    </label>
                    <div className="el-v51-quantity">
                      <button
                        type="button"
                        aria-label={ar ? "تقليل الكمية" : "Decrease quantity"}
                        disabled={quantity <= 1}
                        onClick={() =>
                          setQuantity((value) => Math.max(1, value - 1))
                        }
                      >
                        −
                      </button>
                      <input
                        id="product-quantity"
                        aria-label={ar ? "الكمية" : "Quantity"}
                        type="number"
                        min="1"
                        max={maximum || 1}
                        value={quantity}
                        onChange={(event) =>
                          setQuantity(
                            Math.min(
                              maximum || 1,
                              Math.max(1, Math.trunc(Number(event.target.value) || 1)),
                            ),
                          )
                        }
                      />
                      <button
                        type="button"
                        aria-label={ar ? "زيادة الكمية" : "Increase quantity"}
                        disabled={quantity >= maximum}
                        onClick={() => setQuantity((value) => value + 1)}
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <button
                    className="el-v51-button"
                    data-testid="add-to-cart"
                    disabled={!canPurchase || cartState === "adding"}
                    onClick={() => void addToCart()}
                    type="button"
                  >
                    {!canPurchase
                      ? ar
                        ? "غير متاح للشراء"
                        : "Unavailable"
                      : cartState === "adding"
                        ? ar
                          ? "جارٍ الإضافة…"
                          : "Adding…"
                        : demo
                          ? ar
                            ? "أضف للسلة التجريبية"
                            : "Add to demo cart"
                          : ar
                            ? "أضف للسلة"
                            : "Add to cart"}
                  </button>
                  {cartState === "added" ? (
                    <p role="status">
                      {ar ? "تمت الإضافة. " : "Added. "}
                      <Link to="/cart">{ar ? "عرض السلة" : "View cart"}</Link>
                    </p>
                  ) : null}
                  {cartState === "error" ? (
                    <p role="alert">
                      {ar
                        ? "تعذر تحديث السلة. حاول مجددًا."
                        : "Could not update cart. Please retry."}
                    </p>
                  ) : null}
                  <p>
                    {ar
                      ? "الدفع عند الاستلام · الشحن والإجمالي قبل التأكيد"
                      : "Cash on delivery · Shipping total shown before confirmation"}
                  </p>
                </div>
              </section>
              <section className="el-v51-panel">
                <h2>{ar ? "معلومات المنتج" : "Product information"}</h2>
                {product.specs.length ? (
                  <dl className="el-v51-specs">
                    {product.specs.map((spec) => (
                      <div key={spec.code ?? spec.label}>
                        <dt>{spec.label}</dt>
                        <dd dir="auto">{spec.value}</dd>
                      </div>
                    ))}
                  </dl>
                ) : (
                  <p>
                    {ar
                      ? "المواصفات والضمان قيد المراجعة."
                      : "Specifications and warranty require verification."}
                  </p>
                )}
                {product.warrantyMonths > 0 ? (
                  <p>
                    {ar ? "الضمان بالأشهر: " : "Warranty in months: "}
                    {product.warrantyMonths}
                  </p>
                ) : null}
              </section>
              <div className="el-glass-reassurance">
                <span>
                  <StoreIcon name="cash" size={18} />
                  {ar ? "الدفع عند الاستلام" : "Cash on delivery"}
                </span>
                <span>
                  <StoreIcon name="shield" size={18} />
                  {ar ? "ضمان حسب المنتج" : "Warranty by product"}
                </span>
              </div>
            </>
          ) : null}
        </main>
        <StoreFooter locale={locale} />
      </div>
    </div>
  );
}
