import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Container } from "@/components/Container";
import { OpenBuild } from "@/components/OpenBuild";
import { builds, getBuild, type BuildBlock } from "@/data/builds";

// Static export: every build page is generated at build time; unknown slugs 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return builds.map((b) => ({ slug: b.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const build = getBuild(slug);
  if (!build) return {};
  return {
    title: `${build.title} · AI Builds`,
    description: build.summary,
    alternates: { canonical: `/builds/${build.slug}` },
    openGraph: {
      url: `/builds/${build.slug}`,
      title: `${build.title} · Matthew Steuerman`,
      description: build.summary,
      images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "Matthew Steuerman" }],
    },
  };
}

const linkClass =
  "text-foreground underline decoration-rule underline-offset-4 transition-colors hover:decoration-accent";

/** One labelled row: eyebrow label on the left, content on the right (stacks on mobile). */
function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="grid gap-x-10 gap-y-4 border-t border-rule py-10 md:grid-cols-[1fr_3fr] md:py-12">
      {/* font-sans! — the global h1–h4 serif rule is unlayered, so it outranks a plain utility. */}
      <h2 className="text-eyebrow font-sans! uppercase text-muted md:pt-1.5">{label}</h2>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

const prose = "font-serif text-[19px] leading-relaxed text-foreground/85";

function Block({ block }: { block: BuildBlock }) {
  return (
    <div className="space-y-4">
      {block.lead ? <p className={prose}>{block.lead}</p> : null}
      {block.points ? (
        <ul className="space-y-2.5">
          {block.points.map((point) => (
            <li key={point} className={`${prose} relative pl-6`}>
              <span aria-hidden="true" className="absolute left-0 text-accent">
                –
              </span>
              {point}
            </li>
          ))}
        </ul>
      ) : null}
      {block.close ? <p className={prose}>{block.close}</p> : null}
    </div>
  );
}

export default async function BuildPage({ params }: Props) {
  const { slug } = await params;
  const index = builds.findIndex((b) => b.slug === slug);
  if (index === -1) notFound();
  const build = builds[index];
  const open = build.links[0];
  const prev = builds[index - 1];
  const next = builds[index + 1];

  return (
    <Container as="article" className="py-14 md:py-20" data-reveal>
      <p className="font-sans text-sm text-muted">
        <Link href="/" className="underline decoration-rule underline-offset-4 hover:decoration-accent">
          Matthew Steuerman
        </Link>
        <span aria-hidden="true"> / </span>
        <Link href="/builds/" className="underline decoration-rule underline-offset-4 hover:decoration-accent">
          AI Builds
        </Link>
      </p>

      <p className="mt-8 font-sans text-xs uppercase tracking-[0.12em] text-muted">
        Build {String(index + 1).padStart(2, "0")} · <time dateTime={build.date}>{build.dateLabel}</time>
      </p>
      <h1 className="mt-3 font-serif text-h1">{build.title}</h1>
      <p className="mt-4 max-w-3xl font-serif text-xl italic leading-snug text-foreground/85">
        <span className="not-italic text-muted">Assignment:</span> {build.assignment}
      </p>

      {/* The artifact first: a real screenshot, the concrete result, and the one action that opens it. */}
      <section aria-label="The artifact" className="mt-8 grid gap-8 md:grid-cols-[3fr_2fr] md:items-start">
        {build.image ? (
          <figure className="md:order-1">
            {open ? (
              <a href={open.href} target="_blank" rel="noopener" className="group block">
                <span className="sr-only">{build.cta} (opens in a new tab): </span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={build.image.src}
                  alt={build.image.alt}
                  width={build.image.width}
                  height={build.image.height}
                  decoding="async"
                  className="h-auto w-full border border-rule transition-colors group-hover:border-accent/60"
                />
              </a>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={build.image.src}
                alt={build.image.alt}
                width={build.image.width}
                height={build.image.height}
                decoding="async"
                className="h-auto w-full border border-rule"
              />
            )}
          </figure>
        ) : null}

        <div className="md:order-2">
          <p className="text-eyebrow font-sans uppercase text-muted">Result</p>
          <p className="mt-3 font-serif text-[21px] leading-snug text-foreground">{build.result}</p>
          {open ? (
            <div className="mt-6">
              <OpenBuild link={open} label={build.cta} />
              {open.note ? <p className="mt-2 font-sans text-sm text-muted">{open.note}</p> : null}
            </div>
          ) : null}
          {build.links.length > 1 ? (
            <ul className="mt-6 space-y-3 border-t border-rule pt-5 font-sans text-sm">
              {build.links.slice(1).map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className={linkClass}
                    {...(link.download ? { download: "" } : { target: "_blank", rel: "noopener" })}
                  >
                    {link.label}
                  </a>
                  {link.note ? <span className="block text-muted">{link.note}</span> : null}
                </li>
              ))}
            </ul>
          ) : null}
          <p className="mt-6 font-sans text-xs text-muted">{build.stack.join(" · ")}</p>
        </div>
      </section>

      <div className="mt-12 md:mt-14">
        <Row label="What I built">
          <div className="space-y-8">
            <p className={prose}>{build.built}</p>
            {build.excerpt ? (
              <figure>
                <pre className="overflow-x-auto border border-rule bg-foreground/[0.03] p-5 font-mono text-[13px] leading-relaxed text-foreground/90">
                  <code>{build.excerpt.code}</code>
                </pre>
                <figcaption className="mt-3 font-sans text-sm text-muted">{build.excerpt.caption}</figcaption>
              </figure>
            ) : null}
          </div>
        </Row>

        <Row label="What broke">
          <Block block={build.broke} />
          {build.callout ? (
            <aside className="mt-6 border-l-2 border-accent bg-foreground/[0.03] px-5 py-4">
              <p className="font-sans text-sm font-semibold text-foreground">{build.callout.title}</p>
              <p className="mt-2 font-serif text-[17px] leading-relaxed text-foreground/85">{build.callout.body}</p>
            </aside>
          ) : null}
        </Row>

        <Row label="My revision">
          <Block block={build.revision} />
        </Row>

        <Row label="How I tested it">
          <Block block={{ points: build.testing }} />
        </Row>
      </div>

      <nav
        aria-label="More builds"
        className="mt-6 grid gap-6 border-t border-rule pt-10 font-sans text-sm sm:grid-cols-2"
      >
        <div>
          {prev ? (
            <Link href={`/builds/${prev.slug}/`} className="group block">
              <span className="text-muted">← Previous</span>
              <span className="mt-1 block font-serif text-lg text-foreground underline decoration-rule underline-offset-4 group-hover:decoration-accent">
                {prev.title}
              </span>
            </Link>
          ) : (
            <Link href="/builds/" className={linkClass}>
              All builds
            </Link>
          )}
        </div>
        <div className="sm:text-right">
          {next ? (
            <Link href={`/builds/${next.slug}/`} className="group block">
              <span className="text-muted">Next →</span>
              <span className="mt-1 block font-serif text-lg text-foreground underline decoration-rule underline-offset-4 group-hover:decoration-accent">
                {next.title}
              </span>
            </Link>
          ) : (
            <Link href="/builds/" className={linkClass}>
              All builds
            </Link>
          )}
        </div>
      </nav>
    </Container>
  );
}
