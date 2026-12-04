import { Link, useLocation } from "react-router-dom";
import { ElitedomBrand } from "@/components/store/ElitedomBrand";
import { StoreIcon } from "@/components/store/StoreIcon";
import { FooterSocialLinks } from "@/components/store/FooterSocialLinks";
import type { StoreLocale } from "@/components/store/StoreHeader";
import { clientEnv } from "@/lib/env";
export function StoreFooter({ locale }: { locale: StoreLocale }) {
  const ar = locale === "ar";
  const compact = useLocation().pathname.startsWith("/checkout");
  return (
    <footer className="el-glass-footer">
      <div className="el-glass-footer__top">
        <div>
          <ElitedomBrand />
          <p>
            {ar
              ? "إلكترونيات وإكسسوارات لاحتياجاتك اليومية."
              : "Everyday tech. Clear product details. Real order support."}
          </p>
        </div>
        <span className="el-glass-cod">
          <StoreIcon name="cash" size={20} />
          {ar ? "الدفع عند الاستلام" : "Cash on delivery"}
        </span>
      </div>
      {!compact ? (
        <nav className="el-glass-footer__nav">
          <div>
            <strong>{ar ? "تسوق" : "Shop"}</strong>
            <Link to="/catalog">{ar ? "كل المنتجات" : "All products"}</Link>
            <Link to="/catalog?filters=1">{ar ? "الأقسام" : "Categories"}</Link>
          </div>
          <div>
            <strong>{ar ? "خدمة العملاء" : "Customer care"}</strong>
            <Link to="/account/orders">{ar ? "طلباتي" : "My orders"}</Link>
            <Link to="/information/delivery">{ar ? "الشحن والضمان" : "Delivery & warranty"}</Link>
            <Link to="/information/support">{ar ? "تواصل معنا" : "Contact support"}</Link>
            <Link to="/account/warranty">{ar ? "طلبات الضمان" : "Warranty requests"}</Link>
          </div>
          <div>
            <strong>{ar ? "معلومات" : "Information"}</strong>
            <Link to="/information/privacy">{ar ? "الخصوصية" : "Privacy policy"}</Link>
            <Link to="/information/terms">{ar ? "الشروط والأحكام" : "Terms & conditions"}</Link>
            <Link to="/information/returns">{ar ? "سياسة الاسترجاع" : "Returns policy"}</Link>
          </div>
        </nav>
      ) : null}
      {!compact ? <FooterSocialLinks locale={locale} /> : null}
      <div className="el-glass-footer__bottom">
        <p>© 2026 ELITEDOM · {ar ? "مصر" : "Egypt"} · EGP</p>
        {clientEnv.staticPreview ? (
          <p>
            {ar
              ? "معاينة تصميمية · الأسعار والتوفر قيد التأكيد"
              : "Design preview · Prices and availability pending verification"}
          </p>
        ) : null}
      </div>
    </footer>
  );
}
