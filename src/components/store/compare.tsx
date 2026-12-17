"use client";

import { usePathname } from "next/navigation";
import { Check, Scale, X } from "lucide-react";
import { useEffect } from "react";
import { toast } from "sonner";
import { StoreImage } from "@/components/shared/store-image";
import { compareHref } from "@/lib/compare";
import { MAX_COMPARE, useCompare, type CompareItem } from "@/hooks/use-saved-products";
import { useMounted } from "@/hooks/use-mounted";
import { Link, useI18n } from "@/i18n/client";
import { splitLocale } from "@/i18n/config";
import { fmt, plural } from "@/i18n/fmt";
import { cn } from "@/lib/utils";

export function CompareButton({ item, name, className }: { item: CompareItem; name: string; className?: string }) {
  const { t } = useI18n();
  const mounted = useMounted();
  const on = useCompare((s) => s.items.some((x) => x.slug === item.slug)) && mounted;
  const toggle = useCompare((s) => s.toggle);
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={fmt(on ? t.compare.removeNamed : t.compare.addNamed, { name })}
      onClick={() => {
        const result = toggle(item);
        if (result === "restarted") toast(t.compare.restarted);
        if (result === "full") toast(t.compare.full);
      }}
      className={cn("inline-flex h-11 items-center justify-center gap-2 rounded-xl border-2 px-3 text-[15px] font-semibold transition-colors", on ? "border-ink bg-azur" : "border-input bg-white hover:border-ink", className)}
    >
      {on ? <Check className="size-4.5" strokeWidth={2.5} aria-hidden /> : <Scale className="size-4.5" aria-hidden />} {t.compare.add}
    </button>
  );
}

/** Stays at the bottom while the shopper chooses, with the next step always visible. */
export function CompareTray() {
  const { t, locale } = useI18n();
  const mounted = useMounted();
  const { items, remove, clear } = useCompare();
  const path = splitLocale(usePathname()).path;
  if (!mounted || !items.length || path.startsWith("/comparer")) return null;
  return (
    <section aria-label={t.compare.title} className="compare-tray fixed inset-x-0 bottom-16 z-30 border-t-2 border-ink bg-white animate-in slide-in-from-bottom-4 duration-200 lg:bottom-0 [body:has(.has-sticky-cta)_&]:max-lg:bottom-[4.6rem]">
      <div className="container-page flex items-center gap-3 py-2.5">
        <ul className="flex gap-2">
          {items.map((i, n) => (
            <li key={i.slug} className={cn("relative size-13 rounded-lg p-1", ["bg-azur", "bg-abricot", "bg-secondary"][n])}>
              {i.image ? <span className="relative block size-full"><StoreImage cutout imageKey={i.image} alt="" fill sizes="52px" className="object-contain" /></span> : null}
              <button type="button" onClick={() => remove(i.slug)} aria-label={t.common.close} className="absolute -end-2 -top-2 flex size-6 items-center justify-center rounded-full bg-ink text-white after:absolute after:-inset-2"><X className="size-3.5" aria-hidden /></button>
            </li>
          ))}
          {Array.from({ length: MAX_COMPARE - items.length }, (_, n) => <li key={n} className="size-13 rounded-lg border-2 border-dashed border-input max-sm:hidden" aria-hidden />)}
        </ul>
        <p className="min-w-0 flex-1 text-sm leading-5 sm:text-[15px]" aria-live="polite">{items.length < 2 ? t.compare.addOne : <span className="max-sm:hidden">{plural(locale, items.length, t.compare.selected)}</span>}</p>
        <button type="button" onClick={clear} className="h-11 px-2 text-[15px] underline underline-offset-4 max-sm:hidden">{t.compare.clear}</button>
        {items.length > 1 ? <Link href={compareHref(items.map((i) => i.slug))} className="inline-flex h-12 shrink-0 items-center rounded-xl bg-primary px-5 font-semibold text-primary-foreground hover:bg-brand-strong">{fmt(t.compare.open, { count: items.length })}</Link> : null}
      </div>
    </section>
  );
}

/** Keeps the browser's list equal to the table being read, so the tray and the page never disagree. */
export function SyncCompare({ items }: { items: CompareItem[] }) {
  const key = items.map((i) => i.slug).join(",");
  useEffect(() => {
    if (items.length) useCompare.setState({ items: items.slice(0, MAX_COMPARE) });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` is the content of items
  }, [key]);
  return null;
}
