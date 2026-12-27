import { cn } from "@/lib/utils";

/** App logo: a pulse line on the brand colour. Decorative; the app name is always shown next to it. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm shadow-primary/30",
        className,
      )}
    >
      <svg viewBox="0 0 128 128" fill="none" aria-hidden="true" focusable="false" className="size-[55%]">
        <path
          d="M18 66h27l12-25 19 47 13-27h21"
          stroke="currentColor"
          strokeWidth="9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}
