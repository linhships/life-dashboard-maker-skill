/** The mark: a rounded ink square with a serif letter. */
export function BrandMark({ letter, className = "h-8 w-8 text-lg" }: { letter: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={`flex shrink-0 items-center justify-center rounded-lg bg-slate-900 font-semibold leading-none text-white ${className}`}
      style={{ fontFamily: "var(--font-display)" }}
    >
      {letter}
    </span>
  );
}
