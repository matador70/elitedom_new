import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ProductCard } from "@/components/store/ProductCard";
import { ProductMedia } from "@/components/store/ProductMedia";
import { StoreFooter } from "@/components/store/StoreFooter";
import { StoreHeader } from "@/components/store/StoreHeader";
import { StoreIcon } from "@/components/store/StoreIcon";
import { useStoreLocale } from "@/hooks/useStoreLocale";
import { fetchRichCatalog } from "@/lib/catalog-api";
import { clientEnv } from "@/lib/env";
import type { Product } from "@/types/store";
import "@/styles/storefront.css";

const copy = {
 en: { eyebrow:"COMPUTER ESSENTIALS / GAMING GEAR", title:<>Gear up for<br />better everyday.</>, intro:"Discover everyday tech, gaming accessories and PC essentials. Find the right gear without the guesswork.", shop:"Shop all products", gaming:"Explore gaming", note:"Clear product details · Cash on delivery", featured:"FEATURED GEAR", categories:"Shop by category", products:"Featured products", all:"View all products", names:["Accessories","Gaming","Audio","Computers","Networking","Mobile"], benefits:[["Cash on delivery","Pay when your order arrives"],["Delivery information","Review shipping at checkout"],["Clear warranty","See product warranty terms"],["Order support","Help with your purchases"]], loading:"Loading catalogue…", empty:"No products available yet.", error:"Catalogue temporarily unavailable.", retry:"Try again" },
 ar: { eyebrow:"إكسسوارات · جيمينج · كمبيوتر", title:<>جهّز مكانك.<br />اختار اللي يناسبك.</>, intro:"اختار من إكسسوارات الكمبيوتر والجيمينج بمواصفات وأسعار واضحة.", shop:"تسوق المنتجات", gaming:"تسوق الجيمينج", note:"أسعار واضحة · الدفع عند الاستلام", featured:"منتج مختار", categories:"تسوق حسب القسم", products:"منتجات مختارة", all:"عرض الكل", names:["الإكسسوارات","الجيمينج","الصوتيات","الكمبيوتر","الشبكات","الموبايل"], benefits:[["الدفع عند الاستلام","ادفع عند استلام طلبك"],["التوصيل","التكلفة قبل التأكيد"],["ضمان واضح","شروط ضمان المنتج"],["دعم الطلبات","مساعدة في مشترياتك"]], loading:"بنحمّل الكتالوج…", empty:"لا توجد منتجات متاحة حاليًا.", error:"الكتالوج غير متاح مؤقتًا.", retry:"حاول تاني" }
} as const;
const slugs=["peripherals","gaming","audio","computers","networking","mobile"];
const icons=["cash","delivery","shield","returns"] as const;
export function HomePage() {
 const [locale,setLocale]=useStoreLocale();
 const [products,setProducts]=useState<Product[]>([]);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState(false);
 const [retry,setRetry]=useState(0);
 const ar=locale === "ar";
 const text=copy[locale];
 useEffect(()=>{let active=true;fetchRichCatalog({locale,limit:100}).then(items=>{if(active){setProducts(items);setError(false);}}).catch(()=>{if(active){setProducts([]);setError(true);}}).finally(()=>{if(active)setLoading(false);});return ()=>{active=false;};},[locale,retry]);
 const hero=useMemo(()=>products.find(p=>p.featured&&p.stockQty>0)??products.find(p=>p.featured)??products[0],[products]);
 const curated=useMemo(()=>{const rest=products.filter(p=>p.id!==hero?.id);return [...rest.filter(p=>p.featured),...rest.filter(p=>!p.featured)].slice(0,4);},[products,hero]);
 const categories=useMemo(()=>{const items=slugs.map((slug,index)=>({slug,name:text.names[index]}));const extra=new Map<string,string>();for(const product of products)if(product.category!=="uncategorized"&&!slugs.includes(product.category))extra.set(product.category,product.categoryName);return [...items,...Array.from(extra,([slug,name])=>({slug,name}))];},[products,text]);
 return <div className="el-storefront el-commercial-v2 el-retail-home" data-locale={locale} data-node-id="3:76">
 <div className="el-storefront__shell"><StoreHeader locale={locale} onLocaleChange={setLocale} />
 <main className="el-retail-home-content">
 <section className="el-retail-hero" data-node-id="9:514">
 <div className="el-retail-hero-copy"><p className="el-retail-eyebrow">{text.eyebrow}</p><h1>{text.title}</h1><p className="el-retail-intro">{text.intro}</p><div className="el-retail-hero-actions"><Link className="el-retail-primary" to="/catalog">{text.shop}</Link><Link className="el-retail-secondary el-retail-explore" to="/catalog?category=gaming">{text.gaming}</Link></div><p className="el-retail-note">{text.note}</p></div>
 <div className="el-retail-feature"><div className="el-retail-feature-head"><span>{text.featured}</span>{clientEnv.staticPreview?<small>DEMO</small>:null}</div>{hero?<Link className="el-retail-feature-link" to={"/products/"+encodeURIComponent(hero.id)}><ProductMedia src={hero.image} alt={hero.name} locale={locale} featured /><div className="el-retail-feature-summary"><div><small>{hero.brand}</small><strong dir="auto">{hero.name}</strong></div><b dir="ltr">{new Intl.NumberFormat("en-EG",{maximumFractionDigits:2}).format(hero.priceEgp)} EGP</b></div></Link>:<ProductMedia alt="" locale={locale} featured />}</div>
 </section>
 <section aria-label={ar?"معلومات التسوق":"Shopping benefits"} className="el-retail-benefits" data-node-id="9:540">{text.benefits.map(([title,desc],index)=><div key={title}><StoreIcon name={icons[index]} size={22}/><span><strong>{title}</strong><small>{desc}</small></span></div>)}</section>
 <section className="el-retail-section" aria-labelledby="retail-categories"><div className="el-retail-section-head"><h2 id="retail-categories">{text.categories}</h2><Link to="/catalog">{text.all}</Link></div><div className="el-retail-categories">{categories.map(cat=><Link key={cat.slug} to={"/catalog?category="+encodeURIComponent(cat.slug)}><StoreIcon name="package" size={24}/><span>{cat.name}</span></Link>)}</div></section>
 <section className="el-retail-section" aria-labelledby="retail-products"><div className="el-retail-section-head"><h2 id="retail-products">{text.products}</h2><Link to="/catalog">{text.all}</Link></div>{loading?<div role="status" className="el-retail-state">{text.loading}</div>:error?<div role="alert" className="el-retail-state">{text.error}<button className="el-retail-secondary" type="button" onClick={()=>{setLoading(true);setError(false);setRetry(v=>v+1);}}>{text.retry}</button></div>:curated.length?<div className="el-retail-products">{curated.map(product=><ProductCard key={product.id} product={product} locale={locale}/>)}</div>:<div className="el-retail-state">{text.empty}</div>}</section>
 </main><StoreFooter locale={locale}/></div></div>;
}
