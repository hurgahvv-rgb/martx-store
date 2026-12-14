import {ProductInfo} from "./product-info";
import type { Product } from "@/lib/types";
import { ProductGallery, photoClass } from "@/components/product-gallery";
import { ProductImage } from "@/components/product-image";

export function ProductShowcase({product,selectedImage,children}:{
  product:Product;
  selectedImage?:string;
  children:React.ReactNode;
}){
  const images=Array.from(new Set([
    product.image,...(product.galleryImages??[]),
    ...(product.variants??[]).flatMap(v=>v.image?[v.image]:[])
  ]));
  const story=product.stories?.length ? product.stories :
    product.storyTitle||product.storyDescription||product.storyImage ? [{
      title:product.storyTitle||product.name,
      description:product.storyDescription||product.description,
      image:product.storyImage||product.image
    }] : [];
  return (
    <div className="bg-[#fbfaf7]">
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="items-start gap-12 lg:grid lg:grid-cols-[minmax(0,1.08fr)_minmax(360px,0.92fr)]">
          <ProductGallery images={images} title={product.name} selectedImage={selectedImage && images.includes(selectedImage)?selectedImage:product.image}/>
          <div className="min-w-0">
            <div className="tools purchase">{children}</div>
            <ProductInfo product={product}/>
          </div>
        </div>
      </section>
      {story.length > 0 && (
        <section className="border-t border-stone-200 bg-white">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
            <div className="space-y-12">
              {story.map((block, index) => (
                <div
                  key={index}
                  className={[
                    "grid overflow-hidden bg-[#f3f3f3] lg:grid-cols-2",
                    index % 2 === 1 ? "lg:[&>*:first-child]:order-2" : ""
                  ].join(" ")}
                >
                  <div className="flex min-h-[28rem] items-center justify-center px-8 py-16 text-center sm:px-12 lg:aspect-square lg:px-20">
                    <div className="max-w-lg">
                      <h2 className="text-3xl font-semibold leading-tight text-black sm:text-4xl">
                        {block.title}
                      </h2>
                      <p className="mx-auto mt-7 max-w-md text-base font-normal leading-8 text-stone-700">
                        {block.description}
                      </p>
                    </div>
                  </div>
                  <div className="relative min-h-[28rem] overflow-hidden bg-stone-100 lg:aspect-square">
                    <ProductImage src={block.image} alt={block.title} className={photoClass(block.image)} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

    </div>
  );
}
