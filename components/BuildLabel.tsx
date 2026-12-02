/**
 * "Build 01 · Sept. 10, 2026" — the label above each build's title, on the
 * index cards and the write-up pages. The build number is set in the accent
 * at full weight so a reader can tell at a glance which class build they're
 * looking at; the date follows in a quieter tone.
 */
export function BuildLabel({
  number,
  date,
  dateLabel,
  className = "",
}: {
  number: number;
  date: string;
  dateLabel: string;
  className?: string;
}) {
  return (
    <p className={`font-sans text-sm uppercase tracking-[0.1em] ${className}`}>
      <span className="font-semibold text-accent">Build {String(number).padStart(2, "0")}</span>
      <span aria-hidden="true" className="text-foreground/40">
        {" · "}
      </span>
      <time dateTime={date} className="font-medium text-foreground/75">
        {dateLabel}
      </time>
    </p>
  );
}
