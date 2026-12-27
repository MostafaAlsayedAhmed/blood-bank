import { cn } from "@/lib/utils";

const baseClass =
  "shrink-0 cursor-pointer appearance-none border border-input bg-card shadow-xs outline-none transition-[border-color,background-color,box-shadow] checked:border-primary checked:bg-primary focus-visible:ring-4 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive";

/** Native checkbox (submits without JavaScript), styled with a drawn check mark. */
export function Checkbox({ className, ...props }: Omit<React.ComponentProps<"input">, "type">) {
  return <input type="checkbox" className={cn(baseClass, "ui-check size-5 rounded-[6px]", className)} {...props} />;
}

export function Radio({ className, ...props }: Omit<React.ComponentProps<"input">, "type">) {
  return (
    <input
      type="radio"
      className={cn(baseClass, "size-5 rounded-full checked:shadow-[inset_0_0_0_3.5px_var(--card)]", className)}
      {...props}
    />
  );
}

/** Wraps a Radio or Checkbox and its text in a large, tappable card that highlights when checked. */
export const choiceCardClass =
  "flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-input bg-card px-3.5 py-2.5 text-sm shadow-xs transition-[border-color,background-color,box-shadow] hover:border-muted-foreground/45 has-[:checked]:border-primary has-[:checked]:bg-primary-subtle/60 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-primary/15";
