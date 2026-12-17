import type { Fact } from "@convex/lib/facts";
import { StandingPhoto } from "@/components/shared/standing-photo";
import { Link } from "@/i18n/client";
import { cn } from "@/lib/utils";

type Item = { slug: string; name: string; price: string; image: string; facts: Fact[] };

/** Two products on one split tile; the whole tile opens their comparison. */
export function MiniDuel({ a, b, or, href, label }: { a: Item; b: Item; or: string; href: string; label: string }) {
  return (
    <div className="group relative grid h-full grid-cols-2 overflow-hidden rounded-xl">
      {[a, b].map((p, i) => (
        <div key={p.slug} className={cn("flex min-w-0 flex-col p-3.5 sm:p-5", i ? "bg-abricot" : "bg-azur")}>
          <span className="block h-32 sm:h-44"><StandingPhoto imageKey={p.image} className="transition-transform duration-300 group-hover:-translate-y-1" /></span>
          <span className="mt-3 line-clamp-2 text-sm font-medium leading-5 sm:text-[15px]">{p.name}</span>
          <span className="price mt-auto pt-1 text-lg font-bold sm:text-xl">{p.price}</span>
        </div>
      ))}
      <span className="pointer-events-none absolute start-1/2 top-[4.9rem] flex size-11 -translate-x-1/2 items-center justify-center rounded-full bg-white font-heading font-bold sm:top-[6.4rem] sm:size-12 rtl:translate-x-1/2" aria-hidden>{or}</span>
      <Link href={href} prefetch={false} aria-label={label} className="absolute inset-0 rounded-xl focus-visible:outline-offset-[-3px]" />
    </div>
  );
}
