import { fieldControlClass } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/** Native select: works before JavaScript loads and on low-end phones. */
export function Select({ className, ...props }: React.ComponentProps<"select">) {
  return (
    <div className="relative w-full">
      <select
        className={cn(fieldControlClass, "flex h-11 cursor-pointer appearance-none py-2 ps-3.5 pe-10", className)}
        {...props}
      />
      <svg
        viewBox="0 0 20 20"
        fill="none"
        aria-hidden="true"
        className="pointer-events-none absolute end-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
      >
        <path d="M5 7.5l5 5 5-5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}
