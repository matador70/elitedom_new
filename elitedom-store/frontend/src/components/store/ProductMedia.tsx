import { useState } from "react";
import { StoreIcon } from "@/components/store/StoreIcon";
import type { StoreLocale } from "@/components/store/StoreHeader";
export function ProductMedia({src,alt,locale,featured=false}:{src?:string;alt:string;locale:StoreLocale;featured?:boolean}){
 const [failed,setFailed]=useState<string>();
 const missing=!src||failed===src||src.includes("preview-placeholder.svg");
 const ar=locale==="ar";
 return <div className={"el-retail-media"+(featured?" el-retail-media-featured":"")}>{missing?<div className="el-retail-media-empty"><StoreIcon name="package" size={featured?48:24}/><strong>{ar?"صورة المنتج غير متاحة":featured?"PRODUCT IMAGE":"PRODUCT PHOTO"}</strong><small>{ar?"الصورة الأصلية مطلوبة":featured?"Original photography required":"Asset pending"}</small></div>:<img alt={alt} src={src} loading={featured?"eager":"lazy"} decoding="async" fetchPriority={featured?"high":"auto"} onError={()=>setFailed(src)}/>}</div>;
}
