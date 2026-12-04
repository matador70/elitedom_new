import { validateDeliveryDetails } from "@/lib/checkout-validation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { CheckoutHeader } from "@/components/store/CheckoutHeader";
import { StoreFooter } from "@/components/store/StoreFooter";
import { StoreIcon } from "@/components/store/StoreIcon";
import { useStoreLocale } from "@/hooks/useStoreLocale";
import { restoreSession } from "@/lib/auth-session";
import {
  cartSubtotal,
  loadGuestCart,
  type GuestCartSnapshot,
} from "@/lib/cart-data";
import {
  fetchCheckoutQuote,
  submitRoutedCheckout,
  CheckoutValidationError,
  type CheckoutQuote,
} from "@/lib/checkout-api";
import { DeliveryFields } from "@/components/store/DeliveryFields";
import type { CheckoutDetails } from "@/types/store";
const electronicPaymentsEnabled =
  import.meta.env.VITE_ELECTRONIC_PAYMENTS_ENABLED === "true";
export function CheckoutPage() {
  const [locale, setLocale] = useStoreLocale();
  const ar = locale === "ar";
  const [snapshot, setSnapshot] = useState<GuestCartSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [reload, setReload] = useState(0);
  const [governorate, setGovernorate] = useState("");
  const [quote, setQuote] = useState<CheckoutQuote | null>(null);
  const [quoteError, setQuoteError] = useState(false);
  const [quoteRetry, setQuoteRetry] = useState(0);
  const [payment, setPayment] =
    useState<CheckoutDetails["paymentMethod"]>("cash_on_delivery");
  const [submitting, setSubmitting] = useState(false);
  const lock = useRef(false);
  const [submitError, setSubmitError] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [result, setResult] = useState<{
    orderId: number;
    orderNumber: string;
    status: "success" | "pending";
  } | null>(null);
  useEffect(() => {
    let active = true;
    restoreSession()
      .then((currentSession) => loadGuestCart(locale, currentSession))
      .then((value) => {
        if (active) {
          setSnapshot(value);
          setLoadError(false);
        }
      })
      .catch(() => {
        if (active) setLoadError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [locale, reload]);
  useEffect(() => {
    if (!snapshot || !governorate || snapshot.items.length === 0) return;
    const controller = new AbortController();
    fetchCheckoutQuote(
      governorate,
      snapshot.session,
      snapshot.sessionId,
      controller.signal,
    )
      .then((value) => {
        if (!controller.signal.aborted) {
          setQuote(value);
          setQuoteError(false);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setQuoteError(true);
      });
    return () => controller.abort();
  }, [snapshot, governorate, quoteRetry]);
  const items = snapshot?.items ?? [];
  const subtotal = cartSubtotal(items);
  const money = (value: string | number) =>
    `${new Intl.NumberFormat(ar ? "ar-EG" : "en-EG", { maximumFractionDigits: 2 }).format(Number(value))} EGP`;
  async function placeOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!snapshot || !quote || !items.length || lock.current) return;
    const form = new FormData(event.currentTarget);
    const validation = validateDeliveryDetails(Object.fromEntries(Array.from(form, ([key, value]) => [key, String(value)])), locale);
    setFieldErrors(validation);
    if (Object.keys(validation).length) {
      const field = event.currentTarget.elements.namedItem(Object.keys(validation)[0]) as HTMLElement | null;
      requestAnimationFrame(() => field?.focus());
      return;
    }
    const details: CheckoutDetails = {
      fullName: String(form.get("fullName") ?? "").trim(),
      email: String(form.get("email") ?? "").trim(),
      phone: String(form.get("phone") ?? "").trim(),
      governorate,
      shippingAddress: [form.get("area"), form.get("street")]
        .filter(Boolean)
        .join("\n")
        .trim(),
      notes: String(form.get("notes") ?? "").trim(),
      paymentMethod: payment,
      useLoyaltyPoints: false,
      expectedTotal: quote.amount_total,
    };
    lock.current = true;
    setSubmitting(true);
    setSubmitError(false);
    try {
      const value = await submitRoutedCheckout(
        details,
        snapshot.session,
        snapshot.sessionId,
      );
      if (value.paymentGatewayUrl) {
        window.location.assign(value.paymentGatewayUrl);
        return;
      }
      setResult({
        orderId: value.orderId,
        orderNumber: value.orderNumber,
        status: payment === "cash_on_delivery" ? "success" : "pending",
      });
      window.dispatchEvent(new CustomEvent("elitedom:cart-updated"));
    } catch (error) {
      if (error instanceof CheckoutValidationError) setFieldErrors(Object.fromEntries(error.fieldNames.map(name => [name, ar ? "راجع البيانات في هذا الحقل." : "Check the value in this field."])));
      setSubmitError(true);
      setQuote(null);
      setQuoteError(false);
      setQuoteRetry((value) => value + 1);
    } finally {
      lock.current = false;
      setSubmitting(false);
    }
  }
  return (
    <div className="el-v51-page">
      <div className="el-storefront__shell">
        <CheckoutHeader locale={locale} onLocaleChange={setLocale} />
        <main id="store-main" tabIndex={-1} className="el-v51-main">
          {result ? (
            <section className="el-v51-panel el-v51-confirmation" role="status">
              <StoreIcon
                name={result.status === "success" ? "shield" : "clock"}
                size={32}
              />
              <h1>
                {result.status === "success"
                  ? ar
                    ? "تم استلام الطلب"
                    : "Order received"
                  : ar
                    ? "تأكيد الدفع قيد الانتظار"
                    : "Payment confirmation pending"}
              </h1>
              <p>
                {ar
                  ? "احتفظ برقم طلبك للمتابعة. لا تكرر الطلب أثناء انتظار التأكيد."
                  : "Keep your order number for follow-up. Do not place a duplicate order while awaiting confirmation."}
              </p>
              <strong>
                {ar ? "رقم الطلب: " : "Order number: "}
                {result.orderNumber}
              </strong>
              {snapshot?.session ? (
                <Link to={`/account/orders/${result.orderId}`}>
                  {ar ? "تتبع الطلب" : "Track order"}
                </Link>
              ) : null}
              <Link className="el-v51-button" to="/catalog">
                {ar ? "متابعة التسوق" : "Continue shopping"}
              </Link>
            </section>
          ) : (
            <>
              <h1>{ar ? "إتمام الطلب" : "Checkout"}</h1>
              <Link className="el-v51-back" to="/cart">
                {ar ? "الرجوع للسلة" : "Back to cart"}
              </Link>
              {loading ? (
                <p role="status">
                  {ar ? "جارٍ تحميل السلة…" : "Loading checkout…"}
                </p>
              ) : loadError ? (
                <section className="el-v51-panel el-v51-state">
                  <h2>{ar ? "تعذر تحميل السلة" : "Could not load checkout"}</h2>
                  <button
                    className="el-v51-button"
                    type="button"
                    onClick={() => {
                      setLoading(true);
                      setReload((value) => value + 1);
                    }}
                  >
                    {ar ? "حاول مجددًا" : "Retry"}
                  </button>
                </section>
              ) : !items.length ? (
                <section className="el-v51-panel el-v51-state">
                  <h2>{ar ? "سلتك فارغة" : "Your cart is empty"}</h2>
                  <Link to="/catalog">
                    {ar ? "تسوق المنتجات" : "Browse products"}
                  </Link>
                </section>
              ) : (
                <form className="el-v51-columns" noValidate onSubmit={placeOrder}>
                  <section className="el-v51-panel el-v51-delivery">
                    <h2>{ar ? "بيانات التوصيل" : "Delivery details"}</h2>
                    <p>
                      {ar
                        ? "مش محتاج حساب علشان تطلب."
                        : "No account required to place your order."}
                    </p>
                    {Object.keys(fieldErrors).length ? <p role="alert">{ar ? "راجع الحقول الموضحة أدناه." : "Review the highlighted fields."}</p> : null}
                    <DeliveryFields locale={locale} governorate={governorate} onGovernorateChange={value => { setQuote(null); setQuoteError(false); setGovernorate(value); }} disabled={submitting} errors={fieldErrors} onFieldInput={name => setFieldErrors(current => { if (!current[name]) return current; const next = { ...current }; delete next[name]; return next; })} />
                    <h2 className="el-v51-payment-heading">
                      {ar ? "طريقة الدفع" : "Payment method"}
                    </h2>
                    <button
                      className="el-v51-payment"
                      type="button"
                      aria-pressed={payment === "cash_on_delivery"}
                      onClick={() => setPayment("cash_on_delivery")}
                    >
                      <StoreIcon name="cash" size={20} />
                      {ar ? "الدفع عند الاستلام" : "Cash on delivery"}
                    </button>
                    {electronicPaymentsEnabled ? (
                      <div className="el-v51-payment-options">
                        <button
                          type="button"
                          aria-pressed={payment === "credit_card"}
                          onClick={() => setPayment("credit_card")}
                        >
                          {ar ? "بطاقة" : "Card"}
                        </button>
                        <button
                          type="button"
                          aria-pressed={payment === "mobile_wallet"}
                          onClick={() => setPayment("mobile_wallet")}
                        >
                          {ar ? "محفظة" : "Wallet"}
                        </button>
                      </div>
                    ) : null}
                    <p>
                      {ar
                        ? "راجع الإجمالي والعنوان قبل التأكيد."
                        : "Review your total and address before confirming."}
                    </p>
                  </section>
                  <aside className="el-v51-panel el-v51-summary">
                    <h2>{ar ? "ملخص الطلب" : "Order summary"}</h2>
                    <div>
                      <span>{ar ? "المنتجات" : "Subtotal"}</span>
                      <strong>
                        {money(quote?.amount_subtotal ?? subtotal)}
                      </strong>
                    </div>
                    <div>
                      <span>{ar ? "الشحن" : "Delivery"}</span>
                      <strong>
                        {quote ? money(quote.amount_shipping) : "—"}
                      </strong>
                    </div>
                    <div>
                      <span>{ar ? "الضريبة" : "Tax"}</span>
                      <strong>{quote ? money(quote.amount_tax) : "—"}</strong>
                    </div>
                    <div className="el-v51-summary-total">
                      <span>{ar ? "الإجمالي" : "Total"}</span>
                      <strong>{quote ? money(quote.amount_total) : "—"}</strong>
                    </div>
                    {!governorate ? (
                      <p>
                        {ar
                          ? "اختر المحافظة لحساب الإجمالي"
                          : "Select governorate to calculate total"}
                      </p>
                    ) : !quote && !quoteError ? (
                      <p role="status">
                        {ar ? "جارٍ حساب الإجمالي…" : "Calculating total…"}
                      </p>
                    ) : null}
                    {quoteError ? (
                      <p role="alert">
                        {ar
                          ? "تعذر حساب الإجمالي"
                          : "Could not calculate total"}{" "}
                        <button
                          type="button"
                          onClick={() => {
                            setQuoteError(false);
                            setQuoteRetry((value) => value + 1);
                          }}
                        >
                          {ar ? "حاول مجددًا" : "Retry"}
                        </button>
                      </p>
                    ) : null}
                    {submitError ? (
                      <p role="alert">
                        {ar
                          ? "تعذر تأكيد الطلب. بياناتك محفوظة في النموذج. تحقق من حالة الطلب قبل إعادة المحاولة إذا انقطع الاتصال."
                          : "Could not confirm order. Your details are retained. Check order status before retrying after a lost connection."}
                      </p>
                    ) : null}
                    <button
                      data-testid="confirm-order"
                      className="el-v51-button"
                      type="submit"
                      disabled={!quote || submitting}
                    >
                      {submitting
                        ? ar
                          ? "جارٍ التأكيد…"
                          : "Confirming…"
                        : ar
                          ? "تأكيد الطلب"
                          : "Confirm order"}
                    </button>
                  </aside>
                </form>
              )}
            </>
          )}
        </main>
        <StoreFooter locale={locale} />
      </div>
    </div>
  );
}
