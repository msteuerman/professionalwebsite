import { OpenBuild } from "@/components/OpenBuild";
import { bonusBuilds } from "@/data/bonusBuilds";

/**
 * "Bonus builds" at the foot of /builds: games built on my own time, outside the class
 * assignments. Smaller cards than the class builds (three across), no write-up pages,
 * and one Play button each, so they read as extra rather than as part of the graded set.
 */
export function BonusBuilds() {
  return (
    <section aria-labelledby="bonus-builds" className="mt-16 border-t border-rule pt-10 md:mt-20 md:pt-12">
      <h2 id="bonus-builds" className="font-serif text-h2">
        Bonus builds
      </h2>
      <p className="mt-3 max-w-3xl font-sans text-base leading-relaxed text-foreground/80">
        Three daily word games I’m building with Claude Code on my own time, outside the course
        assignments. They’re still in development. Each runs in the browser and keeps your progress
        on your device.
      </p>

      <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {bonusBuilds.map((game) => (
          <li key={game.slug} className="flex flex-col border border-rule bg-background">
            <a href={game.href} target="_blank" rel="noopener" className="group block">
              <span className="sr-only">Play {game.title} (opens in a new tab): </span>
              {/* A capture of the game mid-play. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={game.thumb.src}
                alt={game.thumb.alt}
                width={game.thumb.width}
                height={game.thumb.height}
                loading="lazy"
                decoding="async"
                className="aspect-[8/5] h-auto w-full border-b border-rule object-cover transition-opacity group-hover:opacity-90"
              />
            </a>
            <div className="flex flex-1 flex-col p-5">
              <p className="font-sans text-xs uppercase tracking-[0.12em] text-muted">In development</p>
              <h3 className="mt-2 font-serif text-xl tracking-tight">{game.title}</h3>
              <p className="mt-2 flex-1 font-sans text-[15px] leading-relaxed text-foreground/80">{game.summary}</p>
              <div className="mt-5">
                <OpenBuild link={{ label: `Play ${game.title}`, href: game.href }} />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
