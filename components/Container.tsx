import type { ReactNode } from "react";

/**
 * Standard content column: centered, max ~1024px, consistent gutters.
 * Full-bleed elements (hero photo, image breaks) render outside this.
 */
export function Container({
  as: Tag = "div",
  className = "",
  children,
  ...rest
}: {
  as?: "div" | "section" | "article" | "header" | "footer" | "main";
  className?: string;
  children: ReactNode;
} & Record<`data-${string}`, string | boolean | undefined>) {
  return (
    <Tag className={`mx-auto w-full max-w-5xl px-6 md:px-10 ${className}`} {...rest}>
      {children}
    </Tag>
  );
}
