import { Link } from "react-router-dom";
import { StoreHeader } from "@/components/store/StoreHeader";
import { StoreFooter } from "@/components/store/StoreFooter";
import { useStoreLocale } from "@/hooks/useStoreLocale";
export function PreviewUnavailablePage() {
  const [locale, setLocale] = useStoreLocale();
  const ar = locale === "ar";
  return (
    <div className="el-v51-page">
      <div className="el-storefront__shell">
        <StoreHeader locale={locale} onLocaleChange={setLocale} />
        <main id="store-main" tabIndex={-1} className="el-v51-main">
          <section className="el-v51-panel el-v51-state">
            <h1>{ar ? "معاينة المتجر" : "Storefront preview"}</h1>
            <p>
              {ar
                ? "الحسابات وبيانات العملاء والإدارة معطلة في المعاينة العامة. يمكنك تجربة تصفح المنتجات والسلة دون بيانات شخصية أو طلبات حقيقية."
                : "Account, customer-data and administration operations are disabled in this public preview. You can browse products and try the demo cart without personal data or real orders."}
            </p>
            <Link className="el-v51-button" to="/catalog">
              {ar ? "تصفح المنتجات" : "Browse products"}
            </Link>
          </section>
        </main>
        <StoreFooter locale={locale} />
      </div>
    </div>
  );
}
