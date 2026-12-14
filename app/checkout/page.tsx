import {FREE_SHIPPING_THRESHOLD} from "@/lib/cart";
import {getStoreProducts} from "@/lib/store-products";
import {products} from "@/lib/data";
import {getStoreSettings} from "@/lib/store-settings";
import {Checkout} from "@/components/checkout";

export const dynamic="force-dynamic";
export default async function Page(){
 const catalog=await getStoreProducts();
 const staticCatalog=catalog===products;
 const settings=await getStoreSettings();
 const bankEnabled=(
   settings.paymentMethods.some(m=>m.id==="bank_transfer"&&m.isActive) &&
   settings.paymentAccounts.some(a=>a.isActive&&a.bank?.trim()&&a.owner?.trim()&&a.number?.trim())
 );
 const methods=bankEnabled?[{id:"bank_transfer",label:"Дансаар шилжүүлэх"}]:[];
 return <Checkout catalog={catalog} methods={methods}
 cityFee={staticCatalog?5000:settings.shippingUlaanbaatarFee}
 provinceFee={staticCatalog?10000:settings.shippingProvinceFee}
 threshold={staticCatalog?FREE_SHIPPING_THRESHOLD:settings.freeShippingThreshold}/>;
}
