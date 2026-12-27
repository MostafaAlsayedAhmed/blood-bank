import { cn } from "@/lib/utils";

/** Shared look for every text-like control (input, select, textarea, date trigger). */
export const fieldControlClass =
  "w-full min-w-0 rounded-xl border border-input bg-card text-sm text-foreground shadow-xs outline-none transition-[border-color,box-shadow,background-color] placeholder:text-muted-foreground/70 hover:border-muted-foreground/45 focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/15 disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60 aria-invalid:border-destructive aria-invalid:bg-destructive/[0.03] aria-invalid:focus-visible:ring-destructive/15";

export function Input({ className, type = "text", ...props }: React.ComponentProps<"input">) {
  return <input type={type} className={cn(fieldControlClass, "flex h-11 px-3.5 py-2", className)} {...props} />;
}
