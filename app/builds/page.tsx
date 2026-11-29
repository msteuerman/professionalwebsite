import type { Metadata } from "next";
import Link from "next/link";
import { BonusBuilds } from "@/components/BonusBuilds";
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
    <Container className="pt-10 pb-20 md:pt-14 md:pb-24" data-reveal>
      <p className="font-sans text-sm text-muted">
        <Link href="/" className="underline decoration-rule underline-offset-4 hover:decoration-accent">
          Matthew Steuerman
        </Link>
      </p>
      <h1 className="mt-3 font-serif text-h1">AI Builds</h1>
      <p className="mt-3 max-w-3xl font-sans text-base leading-relaxed text-foreground/80">
        Six things I built, broke and fixed in Claude Code for {course.name} ({course.instructor},{" "}
        {course.school}, {course.term}). Each opens in the browser with nothing to install; the
        write&#8209;up covers what broke, what I revised and how I tested it.
      </p>

      <ol className="mt-8 grid gap-6 md:mt-10 md:grid-cols-2">
        {builds.map((build, i) => {
          const open = build.links[0];
          return (
            <li
              key={build.slug}
              className="group relative flex flex-col border border-rule bg-background transition-colors hover:border-accent/60"
            >
              {/* A crop of the working artifact, around the part that matters. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={build.thumb.src}
                alt={build.thumb.alt}
                width={build.thumb.width}
                height={build.thumb.height}
                loading={i < 2 ? "eager" : "lazy"}
                decoding="async"
                className="aspect-[8/5] h-auto w-full border-b border-rule object-cover"
              />
              <div className="flex flex-1 flex-col p-6">
                <p className="font-sans text-xs uppercase tracking-[0.12em] text-muted">
                  {String(i + 1).padStart(2, "0")} · <time dateTime={build.date}>{build.dateLabel}</time>
                </p>
                <h2 className="mt-2 font-serif text-2xl tracking-tight">
                  {/* The title link stretches over the whole card, so a click anywhere opens the write-up. */}
                  <Link href={`/builds/${build.slug}/`} className="after:absolute after:inset-0">
                    {build.title}
                  </Link>
                </h2>
                <p className="mt-2 flex-1 font-sans text-[15px] leading-relaxed text-foreground/80">
                  {build.summary}
                </p>
                <div className="relative z-10 mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
                  {open ? <OpenBuild link={open} label={build.cta} /> : null}
                  <Link
                    href={`/builds/${build.slug}/`}
                    className="font-sans text-sm text-foreground underline decoration-rule underline-offset-4 transition-colors hover:decoration-accent group-hover:decoration-accent"
                  >
                    Write-up <span aria-hidden="true" className="text-accent">→</span>
                  </Link>
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      <BonusBuilds />
    </Container>
  );
}
