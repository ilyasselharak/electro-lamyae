"use client";

import { Plus, Scale, X } from "lucide-react";
import { useState } from "react";
import type { FactKey } from "@convex/lib/facts";
import type { ProductCard } from "@convex/lib/products";
import { StandingPhoto } from "@/components/shared/standing-photo";
import { AddToCartButton } from "@/components/store/add-to-cart-button";
import { leads, useFactText } from "@/components/store/facts";
import { Price, usePrice } from "@/components/store/price";
import { compareHref } from "@/lib/compare";
import { useCompare } from "@/hooks/use-saved-products";
import { useMounted } from "@/hooks/use-mounted";
import { Link, useI18n } from "@/i18n/client";
import { localName } from "@/i18n/config";
import { fmt, plural } from "@/i18n/fmt";
import { cn } from "@/lib/utils";

export type Compared = ProductCard & { warrantyMonths: number | null; specs: unknown };
type Spec = { label: string; value: string };
type Cell = { text: string | null; best?: boolean };

const TONE = ["bg-azur", "bg-abricot", "bg-secondary"];
const plain = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

export function CompareTable({ products, suggestions }: { products: Compared[]; suggestions: ProductCard[] }) {
  const { t, locale } = useI18n();
  const price = usePrice();
  const text = useFactText();
  const [onlyDiff, setOnlyDiff] = useState(false);
  const slugs = products.map((p) => p.slug);
  const several = products.length > 1;
  const cheapest = Math.min(...products.map((p) => p.price));

  const rows: { label: string; cells: Cell[]; french?: boolean }[] = [
    { label: t.compare.price, cells: products.map((p) => ({ text: price(p.price), best: several && p.price === cheapest && products.some((q) => q.price !== cheapest) })) },
    ...([...new Set(products.flatMap((p) => p.facts.map((f) => f.k)))] as FactKey[]).map((k) => {
      const facts = products.map((p) => p.facts.find((f) => f.k === k));
      const rest = (i: number) => facts.filter((f, j) => j !== i && f);
      return { label: t.facts[k], cells: facts.map((f, i) => ({ text: f ? text(f) : null, best: Boolean(f) && rest(i).length > 0 && rest(i).every((o) => leads(k, f, o)) })) };
    }),
    { label: t.compare.stock, cells: products.map((p) => ({ text: p.stock > 0 ? t.common.inStock : t.common.outOfStock })) },
    { label: t.compare.warranty, cells: products.map((p) => ({ text: p.warrantyMonths ? (p.warrantyMonths % 12 ? plural(locale, p.warrantyMonths, t.product.months) : plural(locale, p.warrantyMonths / 12, t.product.years)) : null })) },
    { label: t.compare.brand, cells: products.map((p) => ({ text: p.brand?.name ?? null })) },
  ];
  // Then the written specifications, matched on their label. The ones already shown above are skipped.
  const specs = products.map((p) => (Array.isArray(p.specs) ? p.specs : []) as Spec[]);
  const seen = new Set<string>();
  for (const s of specs.flat()) {
    const key = plain(s.label);
    if (seen.has(key) || /^(marque|garantie|classe energetique|reference$)/.test(key)) continue;
    seen.add(key);
    // "Capacité nominale : 8 kg" says again what the figures above already show.
    const repeats = products.every((p, i) => {
      const value = specs[i].find((x) => plain(x.label) === key)?.value;
      const digits = value?.replace(/[\s\u00a0\u202f]/g, "").replace(",", ".").match(/^\d+(\.\d+)?(?=[a-z"]+(\/[a-z]+)?$)/i)?.[0];
      return !value || p.facts.some((f) => f.n != null && f.n === Number(digits));
    });
    if (repeats) continue;
    rows.push({ label: s.label, french: true, cells: specs.map((list) => ({ text: list.find((x) => plain(x.label) === key)?.value ?? null })) });
  }
  const visible = onlyDiff ? rows.filter((r) => new Set(r.cells.map((c) => c.text && plain(c.text))).size > 1) : rows;
  const cols = { gridTemplateColumns: `repeat(${products.length}, minmax(0, 1fr))` };

  return (
    <>
      <div className="mt-6">
        <div className="sticky top-[7.75rem] z-20 bg-white md:top-16 xl:top-32">
          <ul className="grid gap-px" style={cols}>
            {products.map((p, i) => {
              const name = localName(locale, p);
              return (
                <li key={p.id} className={cn("relative flex flex-col p-2.5 sm:p-5", TONE[i], i === 0 && "rounded-ss-xl", i === products.length - 1 && "rounded-se-xl")}>
                  {several ? (
                    <Link href={compareHref(slugs.filter((s) => s !== p.slug))} aria-label={fmt(t.compare.removeNamed, { name })} className="absolute end-1 top-1 z-10 flex size-11 items-center justify-center"><X className="size-5" aria-hidden /></Link>
                  ) : null}
                  <Link href={`/produit/${p.slug}`} className="group block">
                    <span className="mx-auto block h-24 max-w-56 sm:h-40">{p.images[0] ? <StandingPhoto imageKey={p.images[0].key} /> : null}</span>
                    <span className="mt-2.5 line-clamp-3 text-[13px] font-semibold leading-[1.15rem] group-hover:underline sm:line-clamp-2 sm:text-[17px] sm:leading-6">{name}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        {several ? (
          <label className="flex min-h-13 cursor-pointer items-center gap-3 text-[15px] font-medium">
            <input type="checkbox" checked={onlyDiff} onChange={(e) => setOnlyDiff(e.target.checked)} className="size-5 accent-[var(--brand)]" /> {t.compare.onlyDiff}
          </label>
        ) : null}

        <dl aria-label={t.compare.table}>
          {visible.map((r) => (
              <div key={r.label} className="border-t border-border pb-3 pt-2.5">
                <dt className="text-[13px] font-normal text-muted-foreground" lang={r.french && locale === "ar" ? "fr" : undefined}>{r.label}</dt>
                <dd className="mt-1 grid gap-px" style={cols}>
                    {r.cells.map((c, i) => (
                      <span key={products[i].id} lang={r.french && locale === "ar" ? "fr" : undefined} className="min-w-0 pe-2 text-[15px] leading-6 sm:text-[17px]">
                        <span className="sr-only">{localName(locale, products[i])} : </span>
                        {c.text ? <span className={cn("price font-semibold break-words", c.best && cn("rounded-md px-2 py-0.5 box-decoration-clone", TONE[i]))}><bdi dir={/^[A-G]\+*$/.test(c.text) ? "ltr" : undefined}>{c.text}</bdi></span> : <span className="text-sm text-muted-foreground">{t.compare.missing}</span>}
                      </span>
                    ))}
                </dd>
              </div>
            ))}
        </dl>

        <ul className="grid gap-2 border-t border-border pt-5 sm:gap-4" style={cols}>
          {products.map((p) => (
            <li key={p.id}>
              <Price price={p.price} compareAtPrice={p.compareAtPrice} size="sm" />
              <AddToCartButton className="mt-2 w-full px-2 max-sm:h-auto max-sm:min-h-12 max-sm:whitespace-normal max-sm:py-2 max-sm:text-sm max-sm:[&_svg]:hidden" product={{ productId: p.id, slug: p.slug, name: localName(locale, p), price: p.price, imageKey: p.images[0]?.key ?? null, maxQuantity: p.stock }} />
            </li>
          ))}
        </ul>
      </div>

      {suggestions.length ? (
        <section className="mt-14" aria-labelledby="near-title">
          <h2 id="near-title" className="display text-[1.6rem] sm:text-[2rem]">{t.compare.others}</h2>
          <ul className="mt-4 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
            {suggestions.map((p) => (
              <li key={p.id}>
                <Link href={compareHref([...slugs, p.slug])} scroll className="flex h-full items-center gap-3 rounded-xl border-2 border-border p-3 hover:border-ink">
                  <span className="block size-16 shrink-0">{p.images[0] ? <StandingPhoto imageKey={p.images[0].key} /> : null}</span>
                  <span className="min-w-0 flex-1"><span className="line-clamp-2 text-[15px] font-medium leading-5">{localName(locale, p)}</span><span className="price mt-0.5 block font-semibold">{price(p.price)}</span></span>
                  <Plus className="size-5 shrink-0" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}

/** No product in the address: use the ones chosen in this browser, else explain how it works. */
export function EmptyCompare() {
  const { t } = useI18n();
  const mounted = useMounted();
  const items = useCompare((s) => s.items);
  return (
    <div className="mt-6 flex flex-col items-center gap-3 rounded-xl bg-[linear-gradient(to_right,var(--azur)_50%,var(--abricot)_50%)] px-6 py-16 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-white"><Scale className="size-6" aria-hidden /></span>
      <p className="display text-2xl">{t.compare.empty}</p>
      <p className="max-w-md leading-7">{t.compare.emptyText}</p>
      <Link href={mounted && items.length ? compareHref(items.map((i) => i.slug)) : "/recherche"} className="mt-2 inline-flex h-12 items-center rounded-xl bg-primary px-6 font-semibold text-primary-foreground hover:bg-brand-strong">
        {mounted && items.length ? fmt(t.compare.open, { count: items.length }) : t.home.heroShop}
      </Link>
    </div>
  );
}
