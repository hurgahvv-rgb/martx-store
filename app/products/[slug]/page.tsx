import {Catalog} from "@/components/catalog";
export default async function Page({params,searchParams}:{searchParams:Promise<{image?:string}>,params:Promise<{slug:string}>}){
 return <Catalog image={(await searchParams).image} mode="product" slug={(await params).slug}/>;
}
