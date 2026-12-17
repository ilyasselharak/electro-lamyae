"use client";

import { StoreImage } from "@/components/shared/store-image";
import { AddToCartButton } from "@/components/store/add-to-cart-button";
import { CompareButton } from "@/components/store/compare";
import { FactList } from "@/components/store/facts";
import { Price } from "@/components/store/price";
import { WishlistButton } from "@/components/store/wishlist-button";
import { Link, useI18n } from "@/i18n/client";
import { localName } from "@/i18n/config";
import { fmt } from "@/i18n/fmt";
import { discountPercent } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { ProductCard as ProductCardData } from "@convex/lib/products";

/** Products at or under this stock show "Only N left" (real stock, never invented urgency). */
const LOW_STOCK = 3;

/**
 * Photo, name, the figures that decide, price, then "compare" beside "add". On phones the photo
 * stands on the side so the figures of several products line up under the thumb.
 */
export function ProductCard({ product, priority, stacked }: { product: ProductCardData; priority?: boolean; stacked?: boolean }) {
  const { t, locale } = useI18n();
  const name = localName(locale, product);
  const first = product.images[0];
  const off = discountPercent(product.price, product.compareAtPrice);
  const soldOut = product.stock <= 0;

  return (
    <article className={cn("group relative grid h-full gap-x-4", stacked ? "grid-rows-[auto_1fr]" : "grid-cols-[8.5rem_minmax(0,1fr)] sm:grid-cols-1 sm:grid-rows-[auto_1fr]")}>
      <div className={cn("relative overflow-hidden rounded-xl bg-pale", stacked ? "aspect-square" : "min-h-40 sm:aspect-[6/5] sm:min-h-0")}>
        <StoreImage
          cutout
          imageKey={first?.key}
          alt={(locale === "ar" && first?.altAr) || first?.alt || name}
          fill
          sizes="(min-width: 1280px) 300px, (min-width: 640px) 33vw, 180px"
          className={cn("object-contain p-3.5 transition-transform duration-300 group-hover:scale-[1.03] sm:p-7", soldOut && "opacity-45")}
          priority={priority}
        />
        {off ? <span dir="ltr" className="price absolute start-2 top-2 rounded-md bg-abricot px-2 py-1 text-sm font-bold leading-none">-{off}%</span> : null}
        <WishlistButton productId={product.id} name={name} className={cn("absolute end-0.5 top-0.5 z-10", !stacked && "max-sm:hidden")} />
      </div>
      <div className={cn("flex min-w-0 flex-col", stacked ? "pt-3" : "sm:pt-3")}>
        <h3 className="line-clamp-2 font-sans text-[15px] font-medium leading-5 tracking-normal sm:min-h-10">
          <Link href={`/produit/${product.slug}`} prefetch={false} className="after:absolute after:inset-0 after:rounded-xl group-hover:underline focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-ring">{name}</Link>
        </h3>
        <FactList facts={product.facts} className="mt-2" max={3} />
        <div className="mt-auto pt-2.5">
          <Price price={product.price} compareAtPrice={product.compareAtPrice} size="sm" />
          {soldOut ? <p className="text-[13px] text-muted-foreground">{t.common.outOfStock}</p> : product.stock <= LOW_STOCK ? <p className="text-[13px] font-medium text-brand-strong">{fmt(t.product.lowStock, { count: product.stock })}</p> : null}
          <div className="relative z-10 mt-2.5 flex gap-2">
            <CompareButton item={{ slug: product.slug, category: product.category, image: first?.key ?? null }} name={name} className="min-w-0 flex-1" />
            {soldOut ? null : (
              <AddToCartButton
                variant="icon"
                className="shrink-0 bg-primary text-primary-foreground hover:bg-brand-strong"
                product={{ productId: product.id, slug: product.slug, name, price: product.price, imageKey: first?.key ?? null, maxQuantity: product.stock }}
              />
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

/** One product per line on phones (figures beside the photo), three or four columns on wide screens. */
export function ProductGrid({ products, priorityCount = 0, beside }: { products: ProductCardData[]; priorityCount?: number; beside?: boolean }) {
  return (
    <ul className={cn("grid grid-cols-1 gap-x-5 gap-y-7 sm:grid-cols-2 sm:gap-y-11 md:grid-cols-3", beside ? "lg:grid-cols-3 2xl:grid-cols-4" : "lg:grid-cols-4")}>
      {products.map((p, i) => (
        <li key={p.id} className="max-sm:border-b max-sm:border-border max-sm:pb-7"><ProductCard product={p} priority={i < priorityCount} /></li>
      ))}
    </ul>
  );
}

/** Horizontal scroller on phones and tablets; one full row on desktop. */
export function ProductRail({ products }: { products: ProductCardData[] }) {
  return (
    <ul className="-mx-4 flex snap-x scroll-px-4 gap-3.5 overflow-x-auto px-4 pb-2 scrollbar-none sm:-mx-6 sm:scroll-px-6 sm:gap-5 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0">
      {products.slice(0, 8).map((p, i) => (
        <li key={p.id} className={cn("w-[62%] shrink-0 snap-start sm:w-[34%] lg:w-auto", i >= 4 && "lg:hidden")}>
          <ProductCard product={p} stacked />
        </li>
      ))}
    </ul>
  );
}
