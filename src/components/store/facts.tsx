"use client";

import type { Fact, FactKey } from "@convex/lib/facts";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/fmt";
import { cn } from "@/lib/utils";

/** Where a clear winner exists. Watts are left out: more power is not always better. */
const LESS = new Set<FactKey>(["noise"]);
const MORE = new Set<FactKey>(["btu", "inches", "kg", "litres", "spin"]);

export function useFactText() {
  const { t } = useI18n();
  return (f: Fact) => (f.k === "energy" || f.n == null ? (f.v ?? "") : fmt(t.units[f.k], { n: new Intl.NumberFormat("fr-FR", { useGrouping: f.n >= 5000 }).format(f.n).replace(/\s/g, " ") }));
}

/** "A+++" keeps its plus signs on the right in Arabic. */
export function FactValue({ fact }: { fact: Fact }) {
  const text = useFactText();
  return <bdi dir={fact.k === "energy" ? "ltr" : undefined}>{text(fact)}</bdi>;
}

/** Which side has the better figure, or null when they tie or cannot be ranked. */
export function leads(k: FactKey, mine?: Fact, other?: Fact) {
  if (mine?.n == null || other?.n == null || mine.n === other.n) return false;
  return LESS.has(k) ? mine.n < other.n : MORE.has(k) && mine.n > other.n;
}

/** The figures of one product, label then value. */
export function FactList({ facts, className, max = 3 }: { facts: Fact[]; className?: string; max?: number }) {
  const { t } = useI18n();
  if (!facts.length) return null;
  return (
    <dl className={cn("space-y-0.5 text-sm leading-5", className)}>
      {facts.slice(0, max).map((f) => (
        <div key={f.k} className="flex justify-between gap-3">
          <dt className="text-muted-foreground">{t.facts[f.k]}</dt>
          <dd className="price whitespace-nowrap font-semibold"><FactValue fact={f} /></dd>
        </div>
      ))}
    </dl>
  );
}

export type Side = { price: number; facts: Fact[] };

/** Two products face to face: value, what it measures, value. The better figure is on its side's colour. */
export function FaceToFace({ a, b, price, className }: { a: Side; b: Side; price: (c: number) => string; className?: string }) {
  const { t } = useI18n();
  const keys = [...new Set([...a.facts, ...b.facts].map((f) => f.k))].slice(0, 5);
  const cell = "price px-2 py-2 text-center text-[15px] font-semibold sm:text-lg";
  return (
    <table className={cn("w-full table-fixed border-collapse", className)}>
      <caption className="sr-only">{t.compare.table}</caption>
      <tbody>
        <tr className="border-b border-border">
          <td className={cn(cell, a.price < b.price && "bg-azur")}>{price(a.price)}</td>
          <th scope="row" className="px-1 py-2 text-center text-[13px] font-normal text-muted-foreground sm:text-sm">{t.compare.price}</th>
          <td className={cn(cell, b.price < a.price && "bg-abricot")}>{price(b.price)}</td>
        </tr>
        {keys.map((k) => {
          const x = a.facts.find((f) => f.k === k);
          const y = b.facts.find((f) => f.k === k);
          const none = <span className="text-[13px] font-normal text-muted-foreground">{t.compare.missing}</span>;
          return (
            <tr key={k} className="border-b border-border last:border-0">
              <td className={cn(cell, leads(k, x, y) && "bg-azur")}>{x ? <FactValue fact={x} /> : none}</td>
              <th scope="row" className="px-1 py-2 text-center text-[13px] font-normal leading-4 text-muted-foreground sm:text-sm">{t.facts[k]}</th>
              <td className={cn(cell, leads(k, y, x) && "bg-abricot")}>{y ? <FactValue fact={y} /> : none}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
