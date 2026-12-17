"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import type { Fact } from "@convex/lib/facts";
import { StandingPhoto } from "@/components/shared/standing-photo";
import { FaceToFace } from "@/components/store/facts";
import { usePrice } from "@/components/store/price";
import { compareHref } from "@/lib/compare";
import { Link, useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/fmt";
import { cn } from "@/lib/utils";

export type DuelItem = { slug: string; name: string; price: number; facts: Fact[]; image: string };
export type DuelGroup = { slug: string; label: string; pair: [number, number]; items: DuelItem[] };

function Corner({ item, side, onMove, difference }: { item: DuelItem; side: "start" | "end"; onMove: (step: 1 | -1) => void; difference: string | null }) {
  const { t } = useI18n();
  const arrow = "flex size-11 items-center justify-center rounded-full bg-white/70 transition-colors hover:bg-white";
  return (
    <div className={cn("flex min-w-0 flex-col items-center", side === "start" ? "lg:order-1" : "order-2 lg:order-3")}>
      <Link href={`/produit/${item.slug}`} aria-label={item.name} className="group block h-44 w-full max-w-sm sm:h-72 lg:h-[21rem]">
        <span key={item.slug} className="block size-full animate-in fade-in duration-300"><StandingPhoto imageKey={item.image} priority className="transition-transform duration-300 group-hover:-translate-y-1" /></span>
      </Link>
      {/* The floor the appliance stands on. */}
      <span className="h-0.5 w-full max-w-sm bg-ink" aria-hidden />
      <div className="mt-2.5 flex w-full max-w-sm items-start justify-between gap-1">
        <button type="button" onClick={() => onMove(-1)} aria-label={t.home.duelPrev} className={cn(arrow, "max-sm:hidden")}><ChevronLeft className="size-5 rtl:-scale-x-100" aria-hidden /></button>
        <div className="min-w-0 flex-1 text-center" aria-live="polite">
          <p className="line-clamp-2 min-h-10 text-[15px] font-medium leading-5 sm:min-h-12 sm:text-[17px] sm:leading-6"><Link href={`/produit/${item.slug}`} className="hover:underline">{item.name}</Link></p>
          <p className="mt-0.5 min-h-5 text-sm font-semibold">{difference}</p>
        </div>
        <button type="button" onClick={() => onMove(1)} aria-label={t.home.duelNext} className={cn(arrow, "max-sm:hidden")}><ChevronRight className="size-5 rtl:-scale-x-100" aria-hidden /></button>
      </div>
      <div className="mt-1 flex gap-3 sm:hidden">
        <button type="button" onClick={() => onMove(-1)} aria-label={t.home.duelPrev} className={arrow}><ChevronLeft className="size-5 rtl:-scale-x-100" aria-hidden /></button>
        <button type="button" onClick={() => onMove(1)} aria-label={t.home.duelNext} className={arrow}><ChevronRight className="size-5 rtl:-scale-x-100" aria-hidden /></button>
      </div>
    </div>
  );
}

/**
 * The shop's opening move: the question every buyer ends on, with two real appliances and what
 * separates them. The page is split down the middle, one colour per side, and the table keeps them.
 */
export function HeroDuel({ groups, h1 }: { groups: DuelGroup[]; h1: string }) {
  const { t } = useI18n();
  const price = usePrice();
  const [slug, setSlug] = useState(groups[0].slug);
  const group = groups.find((g) => g.slug === slug) ?? groups[0];
  const [pair, setPair] = useState<[number, number]>(group.pair);
  const [a, b] = [group.items[pair[0]], group.items[pair[1]]];

  function move(side: 0 | 1, step: 1 | -1) {
    const n = group.items.length;
    let next = (pair[side] + step + n) % n;
    if (next === pair[1 - side]) next = (next + step + n) % n; // never the same product on both sides
    if (n > 2) setPair(side ? [pair[0], next] : [next, pair[1]]);
    else setPair([pair[1], pair[0]]);
  }
  // Under 50 DH the difference is not an argument.
  const less = (x: DuelItem, y: DuelItem) => (y.price - x.price >= 5000 ? fmt(t.home.duelCheaper, { amount: price(y.price - x.price) }) : x.price === y.price ? t.home.duelSame : null);

  return (
    <section aria-labelledby="home-h1" className="bg-[linear-gradient(to_right,var(--azur)_50%,var(--abricot)_50%)] rtl:bg-[linear-gradient(to_left,var(--azur)_50%,var(--abricot)_50%)]">
      <div className="container-page pb-6 pt-6 sm:pb-10 sm:pt-9">
        <p className="display text-center text-[clamp(2.5rem,8.4vw,6.5rem)]">{t.home.duelTitle}</p>
        <h1 id="home-h1" className="mt-1.5 text-center text-[15px] font-medium sm:text-lg">{h1}</h1>

        <div role="group" aria-label={t.home.duelKind} className="-mx-4 mt-4 flex gap-1.5 overflow-x-auto px-4 scrollbar-none sm:mt-5 lg:flex-wrap lg:justify-center">
          {groups.map((g) => (
            <button
              key={g.slug}
              type="button"
              aria-pressed={g.slug === slug}
              onClick={() => { setSlug(g.slug); setPair(g.pair); }}
              className={cn("h-11 shrink-0 whitespace-nowrap rounded-full px-4 text-[15px] font-medium transition-colors", g.slug === slug ? "bg-ink text-ink-foreground" : "bg-white/65 hover:bg-white")}
            >
              {g.label}
            </button>
          ))}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-5 sm:mt-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,25rem)_minmax(0,1fr)] lg:items-center lg:gap-x-10">
          <Corner item={a} side="start" onMove={(s) => move(0, s)} difference={less(a, b)} />
          <Corner item={b} side="end" onMove={(s) => move(1, s)} difference={less(b, a)} />
          <div className="order-3 col-span-2 overflow-hidden rounded-xl bg-white lg:order-2 lg:col-span-1">
            <FaceToFace a={a} b={b} price={price} />
            <Link href={compareHref([a.slug, b.slug])} className="flex h-13 items-center justify-center bg-primary text-base font-semibold text-primary-foreground transition-colors hover:bg-brand-strong">{t.home.duelCta}</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
