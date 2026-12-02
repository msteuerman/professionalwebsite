import { Hero } from "@/components/Hero";
import { About } from "@/components/About";
import { Experience } from "@/components/Experience";
import { PhotoBreak } from "@/components/PhotoBreak";
import { Section } from "@/components/Section";
import { site } from "@/data/site";

export default function Home() {
  return (
    <>
      <Hero />

      <About />

      <PhotoBreak
        src="/photos/07-lake-among-trees.webp"
        alt="Straight-down aerial of a small lake threading through dense woodland in fall color, with one cluster of trees turned bright pink."
      />

      <Experience />

      <PhotoBreak
        src="/photos/04-land-and-sea.webp"
        alt="Aerial view of a rocky, scrub-covered headland dropping into clear turquoise shallows."
      />

      <Section id="contact" eyebrow="03" title="Contact">
        <p className="max-w-2xl font-sans text-base leading-relaxed text-muted">
          The fastest way to reach me is email.
        </p>
        {/* The address is the closing line of the page: set large, in the serif,
            underlined like every other link — a statement, not a button. */}
        <a
          href={`mailto:${site.email}`}
          className="mt-6 inline-block max-w-full break-words font-serif text-[clamp(1.625rem,0.9rem+3vw,3rem)] leading-tight tracking-tight text-foreground underline decoration-rule decoration-[0.045em] underline-offset-[0.14em] transition-colors hover:decoration-accent"
        >
          {site.email}
        </a>
        {/* School address sits under the closing line, quieter, so the page
            still ends on one statement rather than two competing ones. */}
        <p className="mt-3 font-sans text-base text-muted">
          At W&amp;L:{" "}
          <a
            href={`mailto:${site.schoolEmail}`}
            className="break-words text-foreground underline decoration-rule underline-offset-4 transition-colors hover:decoration-accent"
          >
            {site.schoolEmail}
          </a>
        </p>
        <ul className="mt-8 flex flex-wrap gap-x-8 gap-y-3 font-sans text-base">
          <li>
            <a
              href={site.links.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="text-foreground underline decoration-rule underline-offset-4 transition-colors hover:decoration-accent"
            >
              LinkedIn
            </a>
          </li>
          <li>
            <a
              href={site.links.x}
              target="_blank"
              rel="noopener noreferrer"
              className="text-foreground underline decoration-rule underline-offset-4 transition-colors hover:decoration-accent"
            >
              X
            </a>
          </li>
        </ul>
      </Section>
    </>
  );
}
