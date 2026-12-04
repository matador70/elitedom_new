import { Link } from "react-router-dom";
import { ElitedomBrand } from "@/components/store/ElitedomBrand";
import { FooterSocialLinks } from "@/components/store/FooterSocialLinks";
import type { StoreLocale } from "@/components/store/StoreHeader";
import { clientEnv } from "@/lib/env";
const groups={
 en:[{title:"Shop",items:[["Accessories","/catalog?category=peripherals"],["Gaming & Audio","/catalog?category=gaming"],["Computers","/catalog?category=computers"]]},{title:"Your orders",items:[["Order history","/account/orders"],["Delivery","/account/orders"],["Warranty","/account/warranty"]]},{title:"Support",items:[["Account","/account"],["Returns & warranty","/account/warranty"],["Business enquiries","/business/rfq"]]}],
 ar:[{title:"تسوق",items:[["الإكسسوارات","/catalog?category=peripherals"],["الجيمينج والصوتيات","/catalog?category=gaming"],["الكمبيوتر","/catalog?category=computers"]]},{title:"طلباتك",items:[["طلباتي","/account/orders"],["التوصيل","/account/orders"],["الضمان","/account/warranty"]]},{title:"الدعم",items:[["الحساب","/account"],["المرتجعات والضمان","/account/warranty"],["طلبات الشركات","/business/rfq"]]}]
} as const;
export function StoreFooter({locale}:{locale:StoreLocale}){const ar=locale==="ar";return <footer className="el-retail-footer"><div className="el-retail-footer-head"><Link to="/" aria-label="Elitedom"><ElitedomBrand/></Link><span>{ar?"مصر · EGP":"Egypt · EGP"}</span></div><div className="el-retail-footer-links">{groups[locale].map(group=><div key={group.title}><strong>{group.title}</strong>{group.items.map(([label,href])=><Link key={label} to={href}>{label}</Link>)}</div>)}</div><FooterSocialLinks locale={locale} />{clientEnv.staticPreview?<small>{ar?"معاينة تصميمية — ليست متجرًا منشورًا":"Design preview · Catalogue data is illustrative"}</small>:null}</footer>;}
