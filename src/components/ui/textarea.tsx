import { fieldControlClass } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return <textarea className={cn(fieldControlClass, "flex min-h-20 px-3.5 py-2.5 leading-relaxed", className)} {...props} />;
}
