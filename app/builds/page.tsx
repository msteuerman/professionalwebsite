import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/Container";
import { OpenBuild } from "@/components/OpenBuild";
import { builds, course } from "@/data/builds";

const description =
  "Things I built, broke and fixed in Claude Code for BUS 3221: Managing AI at Washington and Lee.";

export const metadata: Metadata = {
  title: "AI Builds",
  description,
  alternates: { canonical: "/builds" },
  openGraph: {
    url: "/builds",
    title: "AI Builds · Matthew Steuerman",
    description,
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "Matthew Steuerman" }],
  },
};

export default function BuildsPage() {
  return (
    <Container className="py-20 md:py-28" data-reveal>
      <p className="font-sans text-sm text-muted">
        <Link href="/" className="underline decoration-rule underline-offset-4 hover:decoration-accent">
          Matthew Steuerman
        </Link>
      </p>
      <h1 className="mt-4 font-serif text-h1">AI Builds</h1>
      <p className="mt-4 max-w-2xl font-sans text-base leading-relaxed text-foreground/80">
        Each of these was built, run, debugged, tested and revised in Claude Code for{" "}
        {course.name} ({course.instructor}, {course.school}, {course.term}).
      </p>
      <p className="mt-3 max-w-2xl font-sans text-base leading-relaxed text-foreground/80">
        Every build opens in your browser with nothing to install: use its{" "}
        <strong className="font-medium text-foreground">Open</strong> button. The write‑up
        covers what I built, what broke and how I fixed it.
      </p>

      <ol className="mt-14 grid gap-6 md:mt-16 md:grid-cols-2">
        {builds.map((build, i) => {
          const open = build.links[0];
          return (
            <li
              key={build.slug}
              className="group relative flex flex-col border border-rule bg-background p-6 transition-colors hover:border-accent/60 md:p-8"
            >
              <p className="font-sans text-xs uppercase tracking-[0.12em] text-muted">
                {String(i + 1).padStart(2, "0")} · {build.dateLabel}
              </p>
              <h2 className="mt-3 font-serif text-2xl tracking-tight">
                {/* The title link stretches over the whole card, so a click anywhere opens the write-up. */}
                <Link href={`/builds/${build.slug}/`} className="after:absolute after:inset-0">
                  {build.title}
                </Link>
              </h2>
              <p className="mt-3 flex-1 font-sans text-[15px] leading-relaxed text-foreground/80">
                {build.summary}
              </p>
              <p className="mt-5 font-sans text-xs text-muted">{build.stack.join(" · ")}</p>
              <div className="relative z-10 mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
                {open ? <OpenBuild link={open} /> : null}
                <Link
                  href={`/builds/${build.slug}/`}
                  className="font-sans text-sm text-foreground underline decoration-rule underline-offset-4 transition-colors hover:decoration-accent group-hover:decoration-accent"
                >
                  Read the write-up <span aria-hidden="true" className="text-accent">→</span>
                </Link>
              </div>
            </li>
          );
        })}
      </ol>
    </Container>
  );
}
