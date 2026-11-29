import type { BuildLink } from "@/data/builds";

/**
 * The one primary action per build: opens the working build (in a new tab, so the portfolio stays put).
 * Deliberately the only filled button on the site; everything else stays a plain underlined link.
 * `label` overrides the link's own label (cards and page tops use the build's short `cta`).
 */
export function OpenBuild({ link, label, className = "" }: { link: BuildLink; label?: string; className?: string }) {
  const external = !link.download;
  return (
    <a
      href={link.href}
      {...(external ? { target: "_blank", rel: "noopener" } : { download: "" })}
      className={`inline-flex items-center gap-2 bg-accent px-4 py-2.5 font-sans text-sm font-medium text-background transition-colors hover:bg-foreground ${className}`}
    >
      {label ?? link.label}
      <span aria-hidden="true">{external ? "↗" : "↓"}</span>
      {external ? <span className="sr-only"> (opens in a new tab)</span> : null}
    </a>
  );
}
