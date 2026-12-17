import type { Fact } from "@convex/lib/facts";

type Item = { slug: string; name: string; price: number; brand: string | null; facts: Fact[] };

/** How useful it is to show two products face to face: shared figures, close prices, two brands. */
function score(a: Item, b: Item) {
  const shared = a.facts.filter((f) => b.facts.some((g) => g.k === f.k)).length;
  if (!shared) return -1;
  const gap = Math.abs(a.price - b.price) / Math.max(a.price, b.price);
  const differs = a.facts.some((f) => b.facts.some((g) => g.k === f.k && (g.n !== f.n || g.v !== f.v)));
  return Math.min(shared, 3) * 2 + (a.brand !== b.brand ? 3 : 0) + (differs ? 2 : 0) + (gap > 0 ? 1 : 0) - gap * 12;
}

/** Positions of the most useful pairs, best first; a product appears in one pair only. */
export function bestPairs(items: Item[], count = 1): [number, number][] {
  // `items` come cheapest first: prefer the upper half, where the choice costs the most to get wrong.
  const weight = (i: number, j: number) => ((i + j) / (2 * items.length)) * 3;
  const all: { pair: [number, number]; s: number }[] = [];
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) all.push({ pair: [i, j], s: score(items[i], items[j]) });
  const used = new Set<number>();
  const out: [number, number][] = [];
  for (const { pair } of all.filter((x) => x.s > 0).sort((x, y) => y.s + weight(...y.pair) - x.s - weight(...x.pair))) {
    if (out.length >= count) break;
    if (pair.some((p) => used.has(p))) continue;
    pair.forEach((p) => used.add(p));
    out.push(pair);
  }
  return out;
}
