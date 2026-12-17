import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/store/breadcrumbs";
import { SyncCompare } from "@/components/store/compare";
import { CompareTable, EmptyCompare } from "@/components/store/compare-table";
import { getDictionary } from "@/i18n/server";
import { getRelatedProducts } from "@/server/queries/catalog";
import { getComparison } from "@/server/queries/storefront";

// One URL per combination of products: useful to share, useless to index.
export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return { title: t.compare.pageTitle, description: t.compare.metaDescription, robots: { index: false, follow: true } };
}

export default async function ComparePage({ searchParams }: PageProps<"/[lang]/comparer">) {
  const [{ p }, t] = await Promise.all([searchParams, getDictionary()]);
  const slugs = String(Array.isArray(p) ? p[0] : (p ?? "")).split(",").filter((s) => /^[a-z0-9-]{1,200}$/.test(s)).slice(0, 3);
  const products = await getComparison(slugs);
  const first = products[0];
  const near = first && products.length < 3 ? await getRelatedProducts(first.id, first.categoryId, null) : [];
  const shown = new Set(products.map((x) => x.slug));
  return (
    <div className="container-page py-6 sm:py-8">
      <Breadcrumbs items={[{ name: t.compare.title, path: "/comparer" }]} />
      <h1 className="display mt-4 text-[2.1rem] sm:text-[3.25rem]">{t.compare.pageTitle}</h1>
      {products.length ? (
        <>
          <SyncCompare items={products.map((x) => ({ slug: x.slug, category: x.category, image: x.images[0]?.key ?? null }))} />
          <CompareTable products={products} suggestions={near.filter((x) => !shown.has(x.slug) && x.category === first.category && x.stock > 0).slice(0, 4)} />
        </>
      ) : (
        <EmptyCompare />
      )}
    </div>
  );
}
