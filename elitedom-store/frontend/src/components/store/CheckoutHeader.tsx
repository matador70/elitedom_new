import { Link } from "react-router-dom";
import { ElitedomBrand } from "@/components/store/ElitedomBrand";
import { ThemeToggle } from "@/components/store/ThemeToggle";
import type { StoreLocale } from "@/components/store/StoreHeader";
export function CheckoutHeader({
  locale,
  onLocaleChange,
}: {
  locale: StoreLocale;
  onLocaleChange: (locale: StoreLocale) => void;
}) {
  return (
    <header className="el-v51-checkout-header">
      <a className="el-skip-link" href="#store-main" onClick={(event) => { event.preventDefault(); document.getElementById("store-main")?.focus(); }}>{locale === "ar" ? "انتقل للمحتوى" : "Skip to content"}</a>
      <Link to="/">
        <ElitedomBrand />
      </Link>
      <div>
        <button
          type="button"
          className="el-glass-control"
          aria-label={
            locale === "ar" ? "Switch to English" : "Switch to Arabic"
          }
          onClick={() => onLocaleChange(locale === "ar" ? "en" : "ar")}
        >
          {locale === "ar" ? "EN" : "العربية"}
        </button>
        <ThemeToggle className="el-glass-control" locale={locale} />
        <span>{locale === "ar" ? "إتمام الطلب" : "Checkout"}</span>
      </div>
    </header>
  );
}
