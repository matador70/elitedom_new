import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { StoreFooter } from "@/components/store/StoreFooter";
import { StoreHeader } from "@/components/store/StoreHeader";
import { StoreIcon } from "@/components/store/StoreIcon";
import { useStoreLocale } from "@/hooks/useStoreLocale";
import type { CartItem } from "@/types/store";
import { addRemoteCartItem, mapRemoteCart, removeRemoteCartItem, updateRemoteCartItem } from "@/lib/api";
import { restoreSession } from "@/lib/auth-session";
import {
  cartItemCount,
  cartSubtotal,
  loadGuestCart,
  type GuestCartSnapshot,
} from "@/lib/cart-data";
import { purchasableQuantityLimit } from "@/lib/commerce-rules";
import { ProductMedia } from "@/components/store/ProductMedia";
import { clientEnv } from "@/lib/env";
import { changePreviewCart, readPreviewCart } from "@/lib/preview-cart";

const copy = {
  en: {
    title: "Your cart",
    item: "item",
    items: "items",
    local: "In stock",
    onRequest: "Available on request",
    warranty: "warranty",
    remove: "Remove",
    summary: "Order summary",
    products: "Products",
    shipping: "Shipping",
    calculated: "Calculated at checkout",
    total: "Estimated pre-shipping total",
    continue: "Continue to checkout",
    secure: "Final total is confirmed at checkout",
    emptyTitle: "Your cart is empty.",
    emptyText:
      "Add a product from the catalogue and it will stay linked to your cart.",
    shop: "Shop products",
    error: "We could not load your cart.",
    retry: "Retry",
    mutationError: "We could not update this cart item. Try again.",
    decrease: "Decrease quantity",
    increase: "Increase quantity",
    loading: "Loading cart",
  },
  ar: {
    title: "سلة التسوق",
    item: "منتج",
    items: "منتجات",
    local: "متوفر",
    onRequest: "متاح حسب الطلب",
    warranty: "ضمان",
    remove: "إزالة",
    summary: "ملخص الطلب",
    products: "المنتجات",
    shipping: "الشحن",
    calculated: "يُحسب عند إتمام الطلب",
    total: "الإجمالي المبدئي قبل الشحن",
    continue: "متابعة لإتمام الطلب",
    secure: "الإجمالي النهائي يتأكد عند إتمام الطلب",
    emptyTitle: "سلتك فارغة.",
    emptyText: "أضف منتج من الكتالوج وهيفضل مرتبط بسلتك.",
    shop: "تسوق المنتجات",
    error: "تعذر تحميل السلة.",
    retry: "حاول تاني",
    mutationError: "تعذر تحديث المنتج في السلة. حاول تاني.",
    decrease: "قلّل الكمية",
    increase: "زوّد الكمية",
    loading: "جارٍ تحميل السلة",
  },
} as const;

function formatEgp(value: number, locale: "en" | "ar") {
  return new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en-EG", {
    maximumFractionDigits: 2,
  }).format(value);
}

export function CartPage() {
  const [locale, setLocale] = useStoreLocale();
  const navigate = useNavigate();
  const [snapshot, setSnapshot] = useState<GuestCartSnapshot | null>(() => clientEnv.staticPreview ? { items: readPreviewCart() } : null);
  const [loading, setLoading] = useState(!clientEnv.staticPreview);
  const [error, setError] = useState(false);
  const [pendingItemId, setPendingItemId] = useState<number | null>(null);
  const [lastRemoved, setLastRemoved] = useState<CartItem | null>(null);
  const [mutationError, setMutationError] = useState<string | null>(null);
  const text = copy[locale];

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const currentSession = await restoreSession();
      setSnapshot(await loadGuestCart(locale, currentSession));
      setError(false);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [locale]);

  useEffect(() => {
    let active = true;
    restoreSession()
      .then((currentSession) => loadGuestCart(locale, currentSession))
      .then((next) => {
        if (!active) return;
        setSnapshot(next);
        setError(false);
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [locale]);

  async function updateQuantity(itemId: number | undefined, quantity: number) {
    if (
      !snapshot ||
      pendingItemId !== null ||
      !itemId ||
      quantity < 1 ||
      quantity > 100
    )
      return;
    const previousSnapshot = snapshot;
    setPendingItemId(itemId);
    setMutationError(null);
    setSnapshot({
      ...snapshot,
      items: snapshot.items.map((item) =>
        item.serverItemId === itemId ? { ...item, quantity } : item,
      ),
    });
    try {
      if (clientEnv.staticPreview)
        changePreviewCart(
          snapshot.items.find((item) => item.serverItemId === itemId)!.product
            .id,
          quantity,
        );
      else
        await updateRemoteCartItem(
          itemId,
          quantity,
          snapshot.sessionId,
          snapshot.session,
        );
      window.dispatchEvent(new CustomEvent("elitedom:cart-updated"));
    } catch {
      setSnapshot(previousSnapshot);
      setMutationError(text.mutationError);
    } finally {
      setPendingItemId(null);
    }
  }

  async function undoRemoval() {
    if (!snapshot || !lastRemoved || pendingItemId !== null) return;
    setPendingItemId(-1); setMutationError(null);
    try {
      if (clientEnv.staticPreview) {
        const current = readPreviewCart().find(item => item.product.id === lastRemoved.product.id)?.quantity ?? 0;
        changePreviewCart(lastRemoved.product.id, current + lastRemoved.quantity);
        setSnapshot({...snapshot, items:readPreviewCart()});
      } else {
        const serverCart = await addRemoteCartItem({productId:lastRemoved.product.id, quantity:lastRemoved.quantity}, snapshot.sessionId, snapshot.session);
        const known = new Map([...snapshot.items, lastRemoved].map(item => [item.product.id, item.product]));
        const items = mapRemoteCart(serverCart).map(item => {
          const product = known.get(item.product.id);
          return product ? {...item, product:{...product, name:item.product.name, priceEgp:item.product.priceEgp}} : item;
        });
        setSnapshot({...snapshot, items});
      }
      setLastRemoved(null);
      window.dispatchEvent(new CustomEvent("elitedom:cart-updated"));
    } catch { setMutationError(text.mutationError); } finally { setPendingItemId(null); }
  }
  async function removeItem(itemId: number | undefined) {
    if (!snapshot || pendingItemId !== null || !itemId) return;
    const previousSnapshot = snapshot;
    setPendingItemId(itemId);
    setMutationError(null);
    setSnapshot({
      ...snapshot,
      items: snapshot.items.filter((item) => item.serverItemId !== itemId),
    });
    try {
      if (clientEnv.staticPreview)
        changePreviewCart(
          snapshot.items.find((item) => item.serverItemId === itemId)!.product
            .id,
          0,
        );
      else
        await removeRemoteCartItem(
          itemId,
          snapshot.sessionId,
          snapshot.session,
        );
      setLastRemoved(previousSnapshot.items.find(item => item.serverItemId === itemId) ?? null);
      window.dispatchEvent(new CustomEvent("elitedom:cart-updated"));
    } catch {
      setSnapshot(previousSnapshot);
      setMutationError(text.mutationError);
    } finally {
      setPendingItemId(null);
    }
  }

  const items = snapshot?.items ?? [];
  const count = cartItemCount(items);
  const subtotal = cartSubtotal(items);

  return (
    <div className="el-v51-page">
      <div className="el-storefront__shell">
        <StoreHeader locale={locale} onLocaleChange={setLocale} />
        <main id="store-main" tabIndex={-1} className="el-v51-main">
          <h1>{text.title}</h1>
          {lastRemoved ? <div className="el-ux-compare-bar" role="status"><span>{locale === "ar" ? "تم حذف المنتج" : "Item removed"}: <b dir="auto">{lastRemoved.product.name}</b></span><button className="el-ux-secondary" type="button" disabled={pendingItemId !== null} onClick={() => void undoRemoval()}>{locale === "ar" ? "تراجع" : "Undo"}</button></div> : null}
          {mutationError ? <p role="alert">{mutationError}</p> : null}
          {loading ? (
            <p role="status">{text.loading}</p>
          ) : error ? (
            <section className="el-v51-panel el-v51-state">
              <h2>{text.error}</h2>
              <button
                className="el-v51-button"
                onClick={() => void reload()}
                type="button"
              >
                {text.retry}
              </button>
            </section>
          ) : items.length === 0 ? (
            <section className="el-v51-panel el-v51-state">
              <StoreIcon name="cart" size={32} />
              <h2>{text.emptyTitle}</h2>
              <p>{text.emptyText}</p>
              <Link className="el-v51-button" to="/catalog">
                {text.shop}
              </Link>
            </section>
          ) : (
            <>
              <p>
                {count} {count === 1 ? text.item : text.items}
              </p>
              <div className="el-v51-columns">
                <section className="el-v51-cart-items">
                  {items.map((item) => (
                    <article
                      className="el-v51-panel el-v51-cart-item"
                      key={item.product.id}
                    >
                      <ProductMedia
                        src={item.product.image}
                        alt={item.product.name}
                        locale={locale}
                        className={
                          item.product.previewOnly
                            ? "el-preview-photo el-preview-photo--" +
                              item.product.id
                            : ""
                        }
                      />
                      <div>
                        <h2 dir="auto">
                          <Link
                            to={
                              "/products/" + encodeURIComponent(item.product.id)
                            }
                          >
                            {item.product.name}
                          </Link>
                        </h2>
                        <p>
                          {item.product.previewOnly
                            ? locale === "ar"
                              ? "السعر قيد التحديد"
                              : "Price pending"
                            : formatEgp(
                                item.product.priceEgp * item.quantity,
                                locale,
                              ) + " EGP"}
                        </p>
                        <div className="el-v51-quantity">
                          <button
                            type="button"
                            aria-label={text.decrease}
                            disabled={
                              pendingItemId !== null || item.quantity <= 1
                            }
                            onClick={() =>
                              void updateQuantity(
                                item.serverItemId,
                                item.quantity - 1,
                              )
                            }
                          >
                            −
                          </button>
                          <span>{item.quantity}</span>
                          <button
                            type="button"
                            aria-label={text.increase}
                            disabled={
                              pendingItemId !== null ||
                              item.quantity >=
                                (clientEnv.staticPreview
                                  ? 100
                                  : purchasableQuantityLimit(
                                      item.product.stockQty,
                                      item.product.dropshipEnabled,
                                    ))
                            }
                            onClick={() =>
                              void updateQuantity(
                                item.serverItemId,
                                item.quantity + 1,
                              )
                            }
                          >
                            +
                          </button>
                        </div>
                        <button
                          className="el-v51-text-button"
                          disabled={pendingItemId !== null}
                          onClick={() => void removeItem(item.serverItemId)}
                          type="button"
                        >
                          {text.remove}
                        </button>
                      </div>
                    </article>
                  ))}

                  <Link
                    className="el-v51-button el-v51-button--secondary"
                    to="/catalog"
                  >
                    {locale === "ar" ? "متابعة التسوق" : "Continue shopping"}
                  </Link>
                </section>
                <aside className="el-v51-panel el-v51-summary">
                  <h2>{text.summary}</h2>
                  <div>
                    <span>{text.products}</span>
                    <strong>
                      {clientEnv.staticPreview
                        ? "— EGP"
                        : formatEgp(subtotal, locale) + " EGP"}
                    </strong>
                  </div>
                  <div>
                    <span>{text.shipping}</span>
                    <strong>{text.calculated}</strong>
                  </div>
                  <div className="el-v51-summary-total">
                    <span>{text.total}</span>
                    <strong>
                      {clientEnv.staticPreview
                        ? "— EGP"
                        : formatEgp(subtotal, locale) + " EGP"}
                    </strong>
                  </div>
                  <p>
                    {clientEnv.staticPreview
                      ? locale === "ar"
                        ? "المبالغ والتوفر غير مؤكدين في هذه المعاينة."
                        : "Amounts and availability are not confirmed in this preview."
                      : text.secure}
                  </p>
                  <button
                    className="el-v51-button"
                    disabled={pendingItemId !== null}
                    onClick={() => navigate("/checkout")}
                    type="button"
                  >
                    {text.continue}
                  </button>
                </aside>
              </div>
            </>
          )}
        </main>
        <StoreFooter locale={locale} />
      </div>
    </div>
  );
}
