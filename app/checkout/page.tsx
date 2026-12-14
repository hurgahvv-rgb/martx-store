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
 const methods=demo?["Банкны шилжүүлэг","QPay","Хүлээн авахдаа төлөх"].map((label,i)=>({id:String(i),label})):
 settings.paymentMethods.filter(m=>m.isActive&&(
 m.id==="cash_on_delivery"||m.id==="bank_transfer"&&settings.paymentAccounts.some(a=>a.isActive&&a.number)
 )).map(m=>({id:m.id,label:m.id==="bank_transfer"?"Банкны шилжүүлэг":"Хүлээн авахдаа төлөх"}));
 return <Checkout demo={demo} catalog={catalog} methods={methods}
 cityFee={demo?5000:settings.shippingUlaanbaatarFee}
 provinceFee={demo?10000:settings.shippingProvinceFee}
 threshold={demo?DEMO_FREE_SHIPPING:settings.freeShippingThreshold}/>;
}
