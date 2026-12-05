import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { StoreHeader } from "@/components/store/StoreHeader";
import { StoreFooter } from "@/components/store/StoreFooter";
import featuredCampaign from "@/assets/brand/featured-campaign.webp";

type AuthShellProps = {
  children: ReactNode;
  locale: "en" | "ar";
  onLocaleChange: (locale: "en" | "ar") => void;
};

export function AuthShell({ children, locale, onLocaleChange }: AuthShellProps) {
  const ar = locale === "ar";
  return (
    <div className="el-auth-page el-v51-page" dir={ar ? "rtl" : "ltr"}>
      <div className="el-storefront__shell">
        <StoreHeader locale={locale} onLocaleChange={onLocaleChange} />
        <main id="store-main" tabIndex={-1} className="el-auth-layout">
          <section className="el-auth-control-panel" aria-label={ar ? "اكتشف المتجر" : "Discover ELITEDOM"}>
            <img src={featuredCampaign} alt="" width="1200" height="675" />
            <div className="el-auth-campaign-copy">
              <p className="el-auth-eyebrow">ELITEDOM / FEATURED COLLECTION</p>
              <h1>{ar ? "مساحة أفضل لتقنيتك." : "Make space for better tech."}</h1>
              <p className="el-auth-control-copy">{ar ? "اكتشف إكسسوارات الكمبيوتر لعملك ولعبك." : "Discover thoughtful essentials for work, gaming and everyday life."}</p>
              <Link className="el-v8-primary" to="/catalog">{ar ? "اكتشف المجموعة" : "Explore collection →"}</Link>
              <p className="el-editorial-note">{ar ? "صورة توضيحية" : "Illustrative campaign image"}</p>
            </div>
          </section>
          <section className="el-auth-card">{children}</section>
        </main>
        <StoreFooter locale={locale} />
      </div>
    </div>
  );
}
