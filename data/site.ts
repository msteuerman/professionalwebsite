// The hero renders these as two deliberate lines (see components/Hero.tsx).
// Everywhere else (meta description, OG/Twitter, footer tagline) just wants
// running text, so `positioning` below joins them with a middot.
const positioningLine1 = "Senior at Washington & Lee University, Class of 2027";
// The middots are preceded by a non-breaking space (\u00A0) so a wrapped line never
// opens with a stray "·" (footer tagline, meta description).
const positioningLine2 =
  "Incoming Investment Banking Analyst at Deutsche Bank\u00A0· Photographer";

/** Central site content that isn't section-specific. */
export const site = {
  name: "Matthew Steuerman",
  positioningLine1,
  positioningLine2,
  positioning: `${positioningLine1}\u00A0· ${positioningLine2}`,

  email: "mjs25514@gmail.com",
  schoolEmail: "msteuerman@mail.wlu.edu",

  // Canonical, Open Graph, sitemap and robots URLs all derive from this.
  // Vercel production URL until matthewsteuerman.com is registered and connected
  // (Dec 2026: the domain did not resolve, so OG images pointing there were broken).
  // Switch back to "https://matthewsteuerman.com" once it's live.
  url: "https://professionalwebsite-six.vercel.app",

  links: {
    linkedin: "https://www.linkedin.com/in/matthew-steuerman-05bb99217/",
    x: "https://x.com/mattsteuerman",
    instagram: "https://www.instagram.com/matthewsteuerman/",
    linktree: "https://linktr.ee/matthewsteuerman",
    photoArchive: "https://matthewsteuerman.wixsite.com/matthewsteuerman",
  },

  // No résumé PDF hosted — Matthew opted out (home address / cell in the file).
} as const;

export type NavLink = { label: string; href: string };

/**
 * Primary nav, left to right. "Selected Work" was cut (Aug 2026, Matthew:
 * "redundant and dumb"). Photography moved back into primary nav (Sep 2026,
 * Matthew's launch-checklist note) — it's a real page (/photography), not a
 * homepage anchor, so it doesn't take a "/#id" href like the others.
 */
// "AI Builds Portfolio" (Nov 2026; renamed from "AI Builds" Dec 2026): the BUS 3221 build portfolio at /builds — a real page, like Photography.
export const navLinks: NavLink[] = [
  { label: "About", href: "/#about" },
  { label: "Experience", href: "/#experience" },
  { label: "AI Builds Portfolio", href: "/builds/" },
  { label: "Photography", href: "/photography/" },
  { label: "Contact", href: "/#contact" },
];
