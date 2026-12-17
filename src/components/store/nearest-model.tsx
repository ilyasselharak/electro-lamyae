"use client";

import type { Fact } from "@convex/lib/facts";
import { StandingPhoto } from "@/components/shared/standing-photo";
import { FaceToFace, FactValue } from "@/components/store/facts";
import { usePrice } from "@/components/store/price";
import { Link, useI18n } from "@/i18n/client";
import { compareHref } from "@/lib/compare";
import { cn } from "@/lib/utils";

/** The product's figures in one large line, before the price. */
export function FactStrip({ facts, label }: { facts: Fact[]; label: string }) {
  const { t } = useI18n();
  if (!facts.length) return null;
  return (
    <dl aria-label={label} className="mt-5 flex flex-wrap gap-x-8 gap-y-3 border-y border-border py-4">
      {facts.slice(0, 4).map((f) => (
        <div key={f.k} className="flex flex-col-reverse">
          <dt className="text-sm text-muted-foreground">{t.facts[f.k]}</dt>
          <dd className="price font-heading text-2xl font-semibold leading-7 sm:text-[1.75rem] sm:leading-8"><FactValue fact={f} /></dd>
        </div>
      ))}
    </dl>
  );
}

type Item = { slug: string; name: string; price: number; facts: Fact[]; image: string | null };

export function NearestModel({ a, b, title, text }: { a: Item; b: Item; title: string; text: string }) {
  const { t } = useI18n();
  const price = usePrice();
  const corner = (p: Item, tone: string, linked: boolean) => (
    <div className={cn("flex min-w-0 flex-col items-center p-4 text-center sm:p-6", tone)}>
      <span className="block h-32 w-full sm:h-44">{p.image ? <StandingPhoto imageKey={p.image} /> : null}</span>
      <p className="mt-3 line-clamp-3 text-sm font-medium leading-5 sm:text-base sm:leading-6">{linked ? <Link href={`/produit/${p.slug}`} className="underline decoration-2 underline-offset-4">{p.name}</Link> : p.name}</p>
    </div>
  );
  return (
    <section className="mt-12 sm:mt-16" aria-labelledby="near-model">
      <h2 id="near-model" className="display text-[1.7rem] sm:text-[2.25rem]">{title}</h2>
      <p className="mt-1.5 text-muted-foreground">{text}</p>
      <div className="mt-5 grid grid-cols-2 overflow-hidden rounded-xl border border-border lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_minmax(0,1fr)]">
        {corner(a, "bg-azur", false)}
        <div className="order-3 col-span-2 flex flex-col justify-between lg:order-none lg:col-span-1">
          <div className="flex flex-1 items-center"><FaceToFace a={a} b={b} price={price} /></div>
          <Link href={compareHref([a.slug, b.slug])} className="flex h-12 items-center justify-center border-t border-border font-semibold underline decoration-2 underline-offset-4 hover:bg-pale">{t.home.duelCta}</Link>
        </div>
        {corner(b, "bg-abricot", true)}
      </div>
    </section>
  );
}
