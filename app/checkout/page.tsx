import {DEMO_FREE_SHIPPING} from "@/lib/cart";
import {getStoreProducts} from "@/lib/store-products";
import {products} from "@/lib/data";
import {getStoreSettings} from "@/lib/store-settings";
import {Checkout} from "@/components/checkout";

export const dynamic="force-dynamic";
export default async function Page(){
 const catalog=await getStoreProducts();
 const demo=catalog===products;
 const settings=await getStoreSettings();
 const bankEnabled=demo || (
   settings.paymentMethods.some(m=>m.id==="bank_transfer"&&m.isActive) &&
   settings.paymentAccounts.some(a=>a.isActive&&a.number.trim())
 );
 const methods=bankEnabled?[{id:"bank_transfer",label:"Дансаар шилжүүлэх"}]:[];
 return <Checkout demo={demo} catalog={catalog} methods={methods}
 cityFee={demo?5000:settings.shippingUlaanbaatarFee}
 provinceFee={demo?10000:settings.shippingProvinceFee}
 threshold={demo?DEMO_FREE_SHIPPING:settings.freeShippingThreshold}/>;
}
