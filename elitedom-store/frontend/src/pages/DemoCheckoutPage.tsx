import { useState } from "react";
import { Link } from "react-router-dom";
import { CheckoutHeader } from "@/components/store/CheckoutHeader";
import { StoreFooter } from "@/components/store/StoreFooter";
import { StoreIcon } from "@/components/store/StoreIcon";
import { useStoreLocale } from "@/hooks/useStoreLocale";
export function DemoCheckoutPage() {
  const [locale, setLocale] = useStoreLocale();
  const [confirmed, setConfirmed] = useState(false);
  const ar = locale === "ar";
  const labels = ar
    ? [
        "الاسم بالكامل",
        "رقم الموبايل (مطلوب)",
        "البريد الإلكتروني (اختياري)",
        "المحافظة",
        "المنطقة",
        "العنوان بالتفصيل",
        "ملاحظات (اختياري)",
      ]
    : [
        "Full name",
        "Mobile number (required)",
        "Email (optional)",
        "Governorate",
        "Area / district",
        "Full delivery address",
        "Notes (optional)",
      ];
  return (
    <div className="el-v51-page">
      <div className="el-storefront__shell">
        <CheckoutHeader locale={locale} onLocaleChange={setLocale} />
        <main id="store-main" tabIndex={-1} className="el-v51-main">
          {confirmed ? (
            <section className="el-v51-panel el-v51-confirmation">
              <StoreIcon name="shield" size={32} />
              <h1>
                {ar
                  ? "تم استلام الطلب — مثال توضيحي"
                  : "Order received — illustration"}
              </h1>
              <p>
                {ar
                  ? "شاشة توضيحية فقط. لم يتم إرسال طلب حقيقي."
                  : "Illustrative success state. No real order has been placed."}
              </p>
              <strong>
                {ar
                  ? "رقم الطلب يظهر بعد التأكيد الحقيقي"
                  : "Order number: generated after real confirmation"}
              </strong>
              <div className="el-ux-optional-account"><p>{ar ? "إنشاء الحساب اختياري بعد إتمام الطلب." : "Account creation is optional after checkout."}</p><Link to="/auth/create">{ar ? "معاينة إنشاء حساب" : "Preview account creation"}</Link></div>
              <Link className="el-v51-button" to="/catalog">
                {ar ? "متابعة التسوق" : "Continue shopping"}
              </Link>
            </section>
          ) : (
            <>
              <div className="el-checkout-intro">
                <h1>{ar ? "إتمام الطلب" : "Checkout"}</h1>
                <p>{ar ? "تسوق كضيف · لا تحتاج إلى حساب" : "Guest checkout · no account required"}</p>
                <ol className="el-checkout-steps" aria-label={ar ? "مراحل الطلب" : "Checkout progress"}>
                  <li><Link to="/cart">{ar ? "السلة" : "Bag"}</Link></li>
                  <li aria-current="step">{ar ? "إتمام الطلب" : "Checkout"}</li>
                  <li>{ar ? "التأكيد" : "Confirm"}</li>
                </ol>
              </div>
              <Link to="/cart">{ar ? "الرجوع للسلة" : "Back to cart"}</Link>
              <div className="el-v51-columns">
                <section className="el-v51-panel el-v51-delivery">
                  <h2>{ar ? "بيانات التوصيل" : "Delivery details"}</h2>
                  <p>
                    {ar
                      ? "معاينة فقط — إدخال البيانات الشخصية معطل."
                      : "Preview only — personal data entry is disabled."}
                  </p>
                  <fieldset disabled>
                    {labels.map((label) => (
                      <label key={label}>
                        {label}
                        <input placeholder={label} />
                      </label>
                    ))}
                  </fieldset>
                  <h2 className="el-v51-payment-heading">
                    {ar ? "طريقة الدفع" : "Payment method"}
                  </h2>
                  <div className="el-v51-payment">
                    <StoreIcon name="cash" size={20} />
                    {ar ? "الدفع عند الاستلام" : "Cash on delivery"}
                  </div>
                </section>
                <aside className="el-v51-panel el-v51-summary">
                  <h2>{ar ? "ملخص الطلب" : "Order summary"}</h2>
                  <p>{ar ? "موعد التوصيل المتوقع يظهر عند توفر بيانات الشحن." : "Estimated delivery appears when shipping data is available."}</p>
                  {(ar
                    ? ["المنتجات", "الشحن", "الضريبة", "الإجمالي"]
                    : ["Subtotal", "Delivery", "Tax", "Total"]
                  ).map((label) => (
                    <div key={label}>
                      <span>{label}</span>
                      <strong>— EGP</strong>
                    </div>
                  ))}
                  <p>
                    {ar
                      ? "المبالغ والتوفر غير مؤكدين في هذه المعاينة."
                      : "Amounts and availability are not confirmed in this preview."}
                  </p>
                  <button
                    className="el-v51-button"
                    type="button"
                    onClick={() => setConfirmed(true)}
                  >
                    {ar
                      ? "عرض مثال تأكيد الطلب"
                      : "View illustrative confirmation"}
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
