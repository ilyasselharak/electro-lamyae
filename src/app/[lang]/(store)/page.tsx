import { CategoryIcon } from "@/components/shared/category-icon";
import { StandingPhoto } from "@/components/shared/standing-photo";
import { StoreImage } from "@/components/shared/store-image";
import { HeroDuel } from "@/components/store/hero-duel";
import { MiniDuel } from "@/components/store/mini-duel";
import { compareHref } from "@/lib/compare";
import { ProductCard, ProductRail } from "@/components/store/product-card";
import { telHref, waHref } from "@/components/store/contact-links";
import { Price } from "@/components/store/price";
import { WhatsAppIcon } from "@/components/store/whatsapp-button";
import { Link } from "@/i18n/client";
import { localName } from "@/i18n/config";
import { fmt, plural } from "@/i18n/fmt";
import { getDictionary, getLocale } from "@/i18n/server";
import { getActiveBrands, getHomeCollections, getNavCategories } from "@/server/queries/catalog";
import { getBrandRanking, getCategoryCovers, getDuels, getStorefront, type Storefront } from "@/server/queries/storefront";
import { getSettings } from "@/server/queries/settings";
import { getSeoSettings } from "@/server/queries/seo";
import { formatPrice } from "@/lib/money";
import { bestPairs } from "@/lib/duels";
import { keywordList } from "@/lib/seo";
import { localizedMetadata } from "@/lib/seo-server";
import { imageUrl } from "@/lib/images";
import { isLive, resolveSections, type HomeSectionKey } from "@/lib/storefront";
import { cn } from "@/lib/utils";

export const revalidate = 600;

export async function generateMetadata() {
  const [seo, locale] = await Promise.all([getSeoSettings(), getLocale()]);
  const t = await getDictionary(locale);
  const ogKey = seo.homeOgImageKey || seo.ogImageKey;
  // Homepage SEO is edited in Admin → SEO → Page d'accueil (French and Arabic); empty = built-in text.
  const ar = locale === "ar";
  const pick = (fr: string, arValue: string) => (ar ? arValue : fr);
  return localizedMetadata({
    title: pick(seo.homeTitle || seo.defaultTitle, seo.homeTitleAr || seo.defaultTitleAr || t.brand.name),
    absoluteTitle: true,
    description: pick(seo.homeDescription || seo.defaultDescription, seo.homeDescriptionAr || seo.defaultDescriptionAr || t.home.metaDescription),
    path: "/",
    keywords: ar ? keywordList(seo.homeKeywordsAr, seo.defaultKeywordsAr) : keywordList(seo.homeKeywords, seo.defaultKeywords),
    image: ogKey ? imageUrl(ogKey, 1200) : undefined,
    ogTitle: pick(seo.homeOgTitle || seo.ogTitle, seo.homeOgTitleAr || seo.ogTitleAr),
    ogDescription: pick(seo.homeOgDescription || seo.ogDescription, seo.homeOgDescriptionAr || seo.ogDescriptionAr),
    seo,
  });
}

/** Internal path or absolute URL from an admin banner. */
function BannerLink({ href, className, children, label }: { href: string; className?: string; children: React.ReactNode; label?: string }) {
  if (/^https?:/.test(href)) {
    return <a href={href} className={className} aria-label={label}>{children}</a>;
  }
  return <Link href={href.startsWith("/") ? href : `/${href}`} className={className} aria-label={label}>{children}</Link>;
}

function Section({ title, text, href, linkLabel, children, id }: { title: string; text?: string | null; href?: string; linkLabel?: string; children: React.ReactNode; id: string }) {
  return (
    <section className="container-page py-9 sm:py-14" aria-labelledby={id}>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-x-8 gap-y-1 sm:mb-7">
        <h2 id={id} className="display text-[1.9rem] sm:text-[2.75rem]">{title}</h2>
        {href && linkLabel ? <Link href={href} className="py-1 text-[15px] font-medium underline decoration-2 underline-offset-4 hover:decoration-primary">{linkLabel}</Link> : null}
        {text ? <p className="w-full max-w-2xl leading-7 text-muted-foreground">{text}</p> : null}
      </div>
      {children}
    </section>
  );
}

/** Takes over the face-to-face when an admin publishes a hero banner with a photo. */
function BannerHero({ banner, ar, h1, fallbackCta }: { banner: Storefront["banners"][number]; ar: boolean; h1: string; fallbackCta: string }) {
  const title = (ar && banner.titleAr) || banner.title;
  const subtitle = (ar && banner.subtitleAr) || banner.subtitle;
  return (
    <section className="bg-azur">
      <div className="container-page grid items-center gap-6 py-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-12 lg:py-12">
        <div>
          <h1 className="text-[15px] font-medium sm:text-lg">{h1}</h1>
          <p className="display mt-3 text-[clamp(2.1rem,5vw,4rem)]">{title}</p>
          {subtitle ? <p className="mt-4 max-w-lg text-lg leading-8">{subtitle}</p> : null}
          <BannerLink href={banner.href} className="mt-6 inline-flex h-13 items-center rounded-xl bg-primary px-6 font-semibold text-primary-foreground hover:bg-brand-strong">{(ar && banner.ctaLabelAr) || banner.ctaLabel || fallbackCta}</BannerLink>
        </div>
        <BannerLink href={banner.href} className="relative block aspect-[16/10] overflow-hidden rounded-3xl bg-white" label={title}>
          <StoreImage imageKey={banner.imageKey} alt={title} fill priority sizes="(min-width: 1024px) 700px, 100vw" className="object-cover" />
        </BannerLink>
      </div>
    </section>
  );
}

export default async function HomePage() {
  const [collections, categories, covers, brands, ranking, kinds, storefront, settings, seo, locale] = await Promise.all([
    getHomeCollections(),
    getNavCategories(),
    getCategoryCovers(),
    getActiveBrands(),
    getBrandRanking(),
    getDuels(),
    getStorefront(),
    getSettings(),
    getSeoSettings(),
    getLocale(),
  ]);
  const t = await getDictionary(locale);
  const ar = locale === "ar";
  const banners = storefront.banners.filter((b) => isLive(b));
  const heroBanner = banners.find((b) => b.placement === "hero" && b.imageKey) ?? null;
  const promos = banners.filter((b) => b.placement === "promo");
  const liveCollections = storefront.collections.filter((c) => isLive(c) && c.products.length);

  // Six products of each kind are enough to play with on the homepage; the pair shown first is the
  // one with the most figures in common, close prices and two different brands.
  const pairsByKind = kinds.map((g) => ({ g, pairs: bestPairs(g.items, 2) })).filter((k) => k.pairs.length);
  const groups = pairsByKind.map(({ g, pairs }) => {
    const [x, y] = pairs[0];
    const others = g.items.map((_, n) => n).filter((n) => n !== x && n !== y && g.items[n].facts.length).sort((m, n) => Math.abs(m - x) - Math.abs(n - x)).slice(0, 6);
    const kept = [x, y, ...others].sort((m, n) => m - n);
    return {
      slug: g.slug,
      label: localName(locale, g),
      pair: [kept.indexOf(x), kept.indexOf(y)] as [number, number],
      items: kept.map((n) => g.items[n]).map((p) => ({ slug: p.slug, name: localName(locale, p), price: p.price, facts: p.facts, image: p.image })),
    };
  });
  const ready = pairsByKind.slice(1, 4).map(({ g, pairs }) => (pairs[1] ?? pairs[0]).map((n) => g.items[n]));
  // H1 editable per language in Admin → SEO (homeH1 / homeH1Ar).
  const h1 = (ar ? seo.homeH1Ar : seo.homeH1) || t.home.heroTitle;
  const seoText = ar ? seo.homeSeoTextAr : seo.homeSeoText;
  const seoParagraphs = seoText ? seoText.split(/\n{2,}/) : [t.home.seoText1, t.home.seoText2];
  const logos = new Map(brands.map((b) => [b.slug, b.logoKey]));
  const topBrands = ranking.slice(0, 16);
  const wa = waHref(settings.whatsapp, t.home.whatsappGreeting);
  const tel = telHref(settings.phone);
  const price = (c: number) => formatPrice(c, locale);
  const hasHero = Boolean(heroBanner || groups.length);

  const render: Record<HomeSectionKey, () => React.ReactNode> = {
    hero: () => (heroBanner ? <BannerHero key="hero" banner={heroBanner} ar={ar} h1={h1} fallbackCta={t.home.heroShop} /> : groups.length ? <HeroDuel key="hero" groups={groups} h1={h1} /> : null),

    categories: () =>
      categories.length ? (
        <Section key="categories" id="home-categories" title={t.home.popularCategories} href="/recherche" linkLabel={t.header.allProducts}>
          {/* A table of contents: what it is, how many, and the real price range. */}
          <ul className="grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((c) => {
              const cover = covers[c.id];
              return (
                <li key={c.id} className="group relative grid grid-cols-[6rem_minmax(0,1fr)] items-center gap-4 border-t-2 border-ink py-4 sm:grid-cols-[7.5rem_minmax(0,1fr)] sm:py-5">
                  <span className="block h-24 rounded-xl bg-pale p-2 transition-colors group-hover:bg-azur sm:h-30">{cover ? <StandingPhoto imageKey={cover.key} className="object-center" /> : <CategoryIcon name={c.icon} className="size-10" />}</span>
                  <div className="min-w-0">
                    <h3 className="text-xl font-semibold leading-6 sm:text-[1.4rem] sm:leading-7"><Link href={`/categorie/${c.slug}`} className="after:absolute after:inset-0">{localName(locale, c)}</Link></h3>
                    <p className="price mt-1 text-[15px] leading-5 text-muted-foreground">
                      {plural(locale, c._count.products, t.home.categoryCount)}
                      {c.minPrice != null && c.maxPrice != null && c.minPrice < c.maxPrice ? <span className="block">{fmt(t.home.priceRange, { min: price(c.minPrice), max: price(c.maxPrice) })}</span> : null}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </Section>
      ) : null,

    duels: () =>
      ready.length ? (
        <Section key="duels" id="home-duels" title={t.home.duelsTitle} text={t.home.duelsText}>
          <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
            {ready.map(([x, y], i) => {
              const side = (p: typeof x) => ({ slug: p.slug, name: localName(locale, p), price: price(p.price), image: p.image, facts: p.facts });
              return <li key={x.slug} className={cn(i === 2 && "md:max-lg:hidden")}><MiniDuel a={side(x)} b={side(y)} or={t.home.or} href={compareHref([x.slug, y.slug])} label={`${t.compare.title} : ${localName(locale, x)}, ${localName(locale, y)}`} /></li>;
            })}
          </ul>
        </Section>
      ) : null,

    promos: () =>
      promos.length ? (
        <section key="promos" className="container-page py-4 sm:py-6">
          <ul className={cn("grid gap-3 sm:gap-4", promos.length > 1 && "md:grid-cols-2", promos.length > 2 && "xl:grid-cols-3")}>
            {promos.slice(0, 3).map((b) => {
              const subtitle = (ar && b.subtitleAr) || b.subtitle;
              const cta = (ar && b.ctaLabelAr) || b.ctaLabel;
              return (
                <li key={b.id}>
                  <BannerLink href={b.href} className="group grid h-full grid-cols-[minmax(0,1fr)_42%] overflow-hidden rounded-3xl bg-azur">
                    <span className="flex flex-col justify-center gap-2 p-5 sm:p-6">
                      <span className="text-xl font-semibold leading-tight tracking-[-0.02em]">{(ar && b.titleAr) || b.title}</span>
                      {subtitle ? <span className="text-sm leading-6">{subtitle}</span> : null}
                      {cta ? <span className="mt-1 text-sm font-semibold underline decoration-2 underline-offset-4">{cta}</span> : null}
                    </span>
                    <span className="relative min-h-36 bg-white">{b.imageKey ? <StoreImage imageKey={b.imageKey} alt="" fill sizes="(min-width: 768px) 260px, 42vw" className="object-cover" /> : null}</span>
                  </BannerLink>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null,

    deals: () =>
      collections.deals.length ? (
        <section key="deals" className="bg-pale py-9 sm:py-14" aria-labelledby="home-deals">
          <div className="container-page">
            <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-1">
              <h2 id="home-deals" className="display text-[1.9rem] sm:text-[2.75rem]">{t.home.dealsTitle}</h2>
              <Link href="/promotions" className="py-1 text-[15px] font-medium underline decoration-2 underline-offset-4">{t.home.dealsLink}</Link>
              <p className="w-full text-muted-foreground">{t.home.dealsText}</p>
            </div>
            <ul className="mt-5 grid gap-x-10 sm:mt-7 lg:grid-cols-2">
              {collections.deals.slice(0, 6).map((p) => (
                <li key={p.id} className="border-t border-foreground/20">
                  <Link href={`/produit/${p.slug}`} className="group grid grid-cols-[5.5rem_minmax(0,1fr)_auto] items-center gap-4 py-4 sm:grid-cols-[7rem_minmax(0,1fr)_auto]">
                    <span className="block h-22 sm:h-26">{p.images[0] ? <StandingPhoto imageKey={p.images[0].key} className="object-center" /> : null}</span>
                    <span className="min-w-0">
                      <span className="line-clamp-2 text-[15px] font-medium leading-5 group-hover:underline sm:text-base sm:leading-6">{localName(locale, p)}</span>
                      <Price price={p.price} compareAtPrice={p.compareAtPrice} size="md" className="mt-1.5" />
                    </span>
                    <span className="price rounded-lg bg-abricot px-2.5 py-1.5 text-sm font-bold max-sm:hidden sm:text-base">{fmt(t.home.duelCheaper, { amount: price((p.compareAtPrice ?? p.price) - p.price) })}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null,

    bestSellers: () =>
      collections.bestSellers.length ? (
        <Section key="bestSellers" id="home-best" title={t.home.bestTitle} href="/recherche?tri=meilleures-ventes" linkLabel={t.common.seeAll}><ProductRail products={collections.bestSellers} /></Section>
      ) : null,

    newArrivals: () =>
      collections.newest.length ? (
        <Section key="newArrivals" id="home-new" title={t.home.newTitle} href="/recherche?tri=nouveautes" linkLabel={t.common.seeAll}><ProductRail products={collections.newest} /></Section>
      ) : null,

    featured: () =>
      collections.featured.length ? (
        <Section key="featured" id="home-featured" title={t.home.featuredTitle}>
          <ul className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:grid-cols-4">
            {collections.featured.slice(0, 4).map((p) => <li key={p.id}><ProductCard product={p} /></li>)}
          </ul>
        </Section>
      ) : null,

    collections: () =>
      liveCollections.length ? (
        <div key="collections">
          {liveCollections.map((c) => (
            <Section key={c.id} id={`col-${c.id}`} title={(ar && c.titleAr) || c.title || t.home.collectionsFallback} text={ar ? c.descriptionAr : c.description}><ProductRail products={c.products} /></Section>
          ))}
        </div>
      ) : null,

    brands: () =>
      topBrands.length ? (
        <Section key="brands" id="home-brands" title={t.home.brandsTitle}>
          <ul className="grid grid-cols-2 gap-x-6 sm:grid-cols-4 lg:gap-x-10">
            {topBrands.map((b) => {
              const logo = logos.get(b.slug);
              return (
                <li key={b.id}>
                  <Link href={`/marque/${b.slug}`} className="flex min-h-13 items-center justify-between gap-3 border-b border-border py-2 font-heading text-lg font-semibold hover:border-ink sm:text-xl">
                    {logo ? <span className="relative block h-8 w-24"><StoreImage imageKey={logo} alt={b.name} fill sizes="100px" className="object-contain object-left" /></span> : b.name}
                    <span className="price font-sans text-sm font-normal text-muted-foreground">{b.count}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
          {ranking.length > topBrands.length ? (
            <details className="mt-4">
              <summary className="inline-flex min-h-11 cursor-pointer list-none items-center font-medium underline decoration-2 underline-offset-4 [&::-webkit-details-marker]:hidden">{fmt(t.home.brandsMore, { count: ranking.length })}</summary>
              <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
                {ranking.slice(topBrands.length).map((b) => <li key={b.id}><Link href={`/marque/${b.slug}`} className="inline-block py-1 text-muted-foreground hover:text-foreground hover:underline">{b.name}</Link></li>)}
              </ul>
            </details>
          ) : null}
        </Section>
      ) : null,

    service: () => (
      <section key="service" className="mt-4 bg-ink py-10 text-ink-foreground sm:py-16" aria-labelledby="home-service">
        <div className="container-page">
          <h2 id="home-service" className="display text-[1.9rem] sm:text-[2.75rem]">{t.home.serviceTitle}</h2>
          {/* A real sequence, hence the numbers. */}
          <ol className="mt-6 grid gap-7 md:grid-cols-3 md:gap-10">
            {[[t.home.steps.orderTitle, t.home.steps.orderText], [t.home.steps.callTitle, t.home.steps.callText], [t.home.steps.payTitle, t.home.steps.payText]].map(([title, text], i) => (
              <li key={title} className="border-t-2 border-current pt-4">
                <h3 className="text-xl font-semibold"><span className="price me-2 text-abricot" aria-hidden>{i + 1}</span>{title}</h3>
                <p className="mt-1.5 max-w-sm leading-7 opacity-85">{text}</p>
              </li>
            ))}
          </ol>
          <div className="mt-7 flex flex-wrap gap-x-6 gap-y-3 font-medium">
            {wa ? <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 items-center gap-2 rounded-xl bg-success-strong px-5 font-semibold text-white"><WhatsAppIcon className="size-5" /> {t.home.whatsappCta}</a> : null}
            {tel ? <a href={tel} className="inline-flex h-12 items-center underline decoration-2 underline-offset-4">{t.home.serviceCall} <span dir="ltr" className="ms-1.5">{settings.phone}</span></a> : null}
            <Link href="/suivi-commande" className="inline-flex h-12 items-center underline decoration-2 underline-offset-4">{t.home.serviceTrack}</Link>
          </div>
        </div>
      </section>
    ),

    seo: () => (
      <section key="seo" className="container-page py-9 sm:py-14">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:gap-12">
          <h2 className="text-xl font-semibold tracking-[-0.02em] sm:text-2xl">{(ar ? seo.homeSeoHeadingAr : seo.homeSeoHeading) || t.home.seoTitle}</h2>
          <div className="prose-store max-w-[70ch]">
            {seoParagraphs.map((para, i) => <p key={i} className="whitespace-pre-line">{para}</p>)}
          </div>
        </div>
      </section>
    ),
  };

  const sections = resolveSections(storefront.sections);
  // The hero carries the page's only <h1>: without it, keep the heading for search engines and screen readers.
  const heroShown = hasHero && sections.some((s) => s.key === "hero" && s.visible);
  return (
    <>
      {heroShown ? null : <h1 className="sr-only">{h1}</h1>}
      {sections.filter((s) => s.visible).map((s) => render[s.key]())}
    </>
  );
}
