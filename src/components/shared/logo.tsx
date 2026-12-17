"use client";

import { Link, useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";

/** The mark: a tall appliance beside a short one, which also draw an L. Same drawing as /icon.svg. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn("size-9 shrink-0", className)}>
      <rect width="64" height="64" rx="12" fill="var(--brand)" />
      <rect x="14" y="11" width="16" height="42" rx="3" fill="var(--azur)" />
      <rect x="33" y="35" width="17" height="18" rx="3" fill="var(--abricot)" />
    </svg>
  );
}

export function Logo({ className, href = "/", compact }: { className?: string; href?: string; compact?: boolean }) {
  const { t } = useI18n();
  return (
    <Link href={href} className={cn("flex items-center gap-2.5", className)} aria-label={t.brand.homeLabel}>
      <LogoMark />
      <span className={cn("whitespace-nowrap font-heading text-[23px] font-bold leading-none tracking-[-0.02em]", compact && "max-[380px]:text-lg")}>{t.brand.name}</span>
    </Link>
  );
}
