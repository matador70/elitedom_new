import { Link, useLocation } from "react-router-dom";
import { ElitedomBrand } from "@/components/store/ElitedomBrand";
import { FooterSocialLinks } from "@/components/store/FooterSocialLinks";
import type { StoreLocale } from "@/components/store/StoreHeader";
import { clientEnv } from "@/lib/env";
import { hasApprovedStorePolicies, storePolicies } from "@/lib/store-policies";

export function StoreFooter({ locale }: { locale: StoreLocale }) {
  const ar = locale === "ar";
  const compact = useLocation().pathname.startsWith("/checkout") && !clientEnv.staticPreview;
  const approved = hasApprovedStorePolicies(storePolicies);
  return (
    <footer className="el-glass-footer">
      <div className="el-glass-footer__top">
        <div>
          <ElitedomBrand />
          <p>{ar ? "إكسسوارات تقنية مختارة بعناية." : "Thoughtfully selected tech essentials."}</p>
        </div>
        {!compact ? <FooterSocialLinks locale={locale} /> : null}
      </div>
      {!compact ? (
        <nav className="el-glass-footer__nav" aria-label={ar ? "روابط المتجر" : "Footer navigation"}>
          <div>
            <strong>{ar ? "تسوق" : "Shop"}</strong>
            <Link to="/catalog">{ar ? "كل المنتجات" : "All products"}</Link>
            <Link to="/catalog?filters=1">{ar ? "الأقسام" : "Categories"}</Link>
          </div>
          <div>
            <strong>{ar ? "الحساب" : "Account"}</strong>
            <Link to="/auth">{ar ? "تسجيل الدخول" : "Sign in"}</Link>
            <Link to="/account/orders">{ar ? "طلباتي" : "My orders"}</Link>
            <Link to="/account/warranty">{ar ? "طلبات الضمان" : "Warranty requests"}</Link>
          </div>
          <div>
            <strong>{ar ? "المساعدة والدعم" : "Help & support"}</strong>
            <Link to="/information/support">{ar ? "مركز المساعدة" : "Help center"}</Link>
            <Link to="/information/delivery">{ar ? "الشحن والضمان" : "Delivery & warranty"}</Link>
            <Link to="/information/returns">{ar ? "سياسة الاسترجاع" : "Returns policy"}</Link>
          </div>
          <div>
            <strong>{ar ? "معلومات" : "Information"}</strong>
            <Link to="/information/privacy">{ar ? "الخصوصية" : "Privacy policy"}</Link>
            <Link to="/information/terms">{ar ? "الشروط والأحكام" : "Terms & conditions"}</Link>
          </div>
          <div>
            <strong>{ar ? "تواصل مع ELITEDOM" : "Contact ELITEDOM"}</strong>
            {approved ? <>
              <a href={`mailto:${storePolicies.supportEmail}`}>{storePolicies.supportEmail}</a>
              <a href={`tel:${storePolicies.supportPhone.replace(/[^+\d]/g, "")}`}>{storePolicies.supportPhone}</a>
            </> : <Link to="/information/support">{ar ? "تواصل معنا" : "Contact support"}</Link>}
            <p>{ar ? "مصر" : "Egypt"} · EGP</p>
          </div>
        </nav>
      ) : null}
      <div className="el-glass-footer__bottom">
        <p>© 2026 ELITEDOM · {ar ? "مصر" : "Egypt"}</p>
        {clientEnv.staticPreview ? <p>{ar ? "معاينة تصميمية · الأسعار والتوفر قيد التأكيد" : "Design preview · Prices and availability pending verification"}</p> : null}
        <p>{ar ? "العربية" : "English"} · EGP</p>
      </div>
    </footer>
  );
}
