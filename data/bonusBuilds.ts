/**
 * Bonus builds: games Matthew is building with Claude Code on his own time, outside the
 * BUS 3221 assignments. Rendered as a short section at the bottom of /builds.
 *
 * Unlike `builds`, these have no write-up page and make no "what broke / revision"
 * claims: they are still in development. Each card is a screenshot, a one-line
 * description and a Play button.
 *
 * The playable files are copies of the latest version from each game's own Claude Code
 * session, at public/demos/<slug>/index.html. When a game gets a new version, copy the
 * new file over that one (same path) and recapture its card if the screen changed.
 * Each game is a single self-contained HTML file that keeps progress in localStorage.
 */
import type { BuildImage } from "@/data/builds";

export type BonusBuild = {
  slug: string;
  title: string;
  /** What you do in one or two plain sentences. */
  summary: string;
  /** Folder URL of the playable game (never .../index.html: Vercel 404s the .html path). */
  href: string;
  thumb: BuildImage;
};

export const bonusBuilds: BonusBuild[] = [
  {
    slug: "crossover",
    title: "Crossover",
    summary:
      "Fill each square of a grid with an animal or a U.S. state that fits both its row and its column, against the clock. A Classic 3×3 and a Big 4×4 board every day; less common answers score more.",
    href: "/demos/crossover/",
    thumb: {
      src: "/img/builds/cards/crossover.webp",
      alt: "A Crossover animals board in play: 2:27 left, Shark and Lion filled in the Meat eater row under Fish and Bigger than you, with Insect, Starts with C and Found in S. America still open.",
      width: 960,
      height: 600,
    },
  },
  {
    slug: "rulebreaker",
    title: "Rulebreaker",
    summary:
      "Test words to crack the secret rule that decides which ones get in, then prove it by sorting three fresh words. Three rules a day, scored against par like golf.",
    href: "/demos/rulebreaker/",
    thumb: {
      src: "/img/builds/cards/rulebreaker.webp",
      alt: "A Rulebreaker rule in progress after two tests: PACK, BALL and DRAFT sorted In, HAMMER, COURSE and BEFORE sorted Out, par 3.",
      width: 960,
      height: 600,
    },
  },
  {
    slug: "climb",
    title: "Climb",
    summary:
      "Name a 4-letter answer in today’s category, then 5 letters, then 6, with 20 seconds a rung and one skip. See how high you can climb.",
    href: "/demos/climb/",
    thumb: {
      src: "/img/builds/cards/climb.webp",
      alt: "The first rung of a Climb: name a 4-letter color, with 19 seconds left and rungs 5 through 8 waiting above.",
      width: 960,
      height: 600,
    },
  },
];
