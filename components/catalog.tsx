import {DEMO_FREE_SHIPPING} from "@/lib/cart";
import {getStoreSettings} from "@/lib/store-settings";
import {Store} from "@/components/store";
import {products as samples} from "@/lib/data";
import {getStoreProducts} from "@/lib/store-products";
import {notFound} from "next/navigation";

export async function Catalog({mode,slug,image}:{image?:string,mode:string,slug?:string}){
 const products=await getStoreProducts();
 if(slug&&!products.some(p=>p.slug===decodeURIComponent(slug))) notFound();
 const threshold=products===samples?DEMO_FREE_SHIPPING:(await getStoreSettings()).freeShippingThreshold;
 return <Store threshold={threshold} initialImage={image} demo={products===samples} key={slug??mode} products={products} mode={mode} slug={slug && decodeURIComponent(slug)}/>;
}

