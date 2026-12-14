import {DemoOrders,Receipt} from "@/components/checkout";
import {getStoreSettings} from "@/lib/store-settings";
export default async function Page({searchParams}:{searchParams:Promise<{demo?:string}>}){
 if((await searchParams).demo)return <DemoOrders receipt/>;
 const settings=await getStoreSettings();
 return <Receipt accounts={settings.paymentAccounts.filter(a=>a.isActive&&a.number)}/>;
}
