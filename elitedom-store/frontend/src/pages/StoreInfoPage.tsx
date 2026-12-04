import { Link, useParams } from "react-router-dom";
import { StoreHeader } from "@/components/store/StoreHeader";
import { StoreFooter } from "@/components/store/StoreFooter";
import { useStoreLocale } from "@/hooks/useStoreLocale";
import { hasApprovedStorePolicies, storePolicies, policyTopics, type PolicyTopic } from "@/lib/store-policies";
const topics: Record<string, [string, string]> = {
  delivery: ["Delivery & warranty", "الشحن والضمان"],
  support: ["Contact support", "تواصل معنا"],
  privacy: ["Privacy policy", "الخصوصية"],
  terms: ["Terms & conditions", "الشروط والأحكام"],
  returns: ["Returns policy", "سياسة الاسترجاع"],
};
export function StoreInfoPage() {
  const { topic = "" } = useParams();
  const [locale, setLocale] = useStoreLocale();
  const ar = locale === "ar";
  const known = policyTopics.includes(topic as PolicyTopic);
  const approved = hasApprovedStorePolicies(storePolicies);
  const title =
    topics[topic]?.[ar ? 1 : 0] ??
    (ar ? "معلومات المتجر" : "Store information");
  return (
    <div className="el-v51-page">
      <div className="el-storefront__shell">
        <StoreHeader locale={locale} onLocaleChange={setLocale} />
        <main id="store-main" tabIndex={-1} className="el-v51-main">
          <section className="el-v51-panel">
            <h1>{title}</h1>
            {approved && known ? (<>
              <p>{ar ? "تاريخ السريان" : "Effective date"}: {storePolicies.effectiveDate}</p>
              {storePolicies.pages[topic as PolicyTopic][locale].map((paragraph, index) => <p key={index}>{paragraph}</p>)}
              {topic === "support" ? <p><a href={`mailto:${storePolicies.supportEmail}`}>{storePolicies.supportEmail}</a> · <a href={`tel:${storePolicies.supportPhone.replace(/[^+\d]/g, "")}`}>{storePolicies.supportPhone}</a></p> : null}
            </>) : <p>
              {ar
                ? "هذه المعلومات قيد مراجعة صاحب المتجر قبل الإطلاق التجاري. لا توجد شروط أو بيانات تواصل معتمدة للنشر حاليًا."
                : "This information is awaiting the store owner's review before commercial launch. Approved policy terms and contact details are not yet available for publication."}
            </p>}
            <Link
              className="el-v51-button el-v51-button--secondary"
              to="/catalog"
            >
              {ar ? "الرجوع للمنتجات" : "Back to products"}
            </Link>
          </section>
        </main>
        <StoreFooter locale={locale} />
      </div>
    </div>
  );
}
