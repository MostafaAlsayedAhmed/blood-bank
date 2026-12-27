"use client";

import { useId, useRef, useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";

export type TabItem = {
  id: string;
  label: string;
  /** Small trailing marker, e.g. a count or an attention dot. */
  indicator?: React.ReactNode;
  content: React.ReactNode;
};

function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}
const readHash = () => window.location.hash.slice(1);
const serverHash = () => "";

/**
 * Accessible tabs (WAI-ARIA pattern). All panels are rendered on the server and toggled on the
 * client, so switching tabs never reloads the page. The active tab lives in the URL hash so links
 * like `#eligibility` open it; hashes hold tab ids only, never data.
 */
export function Tabs({ items, label, className }: { items: readonly TabItem[]; label: string; className?: string }) {
  const baseId = useId();
  const hash = useSyncExternalStore(subscribe, readHash, serverHash);
  const active = items.some((i) => i.id === hash) ? hash : items[0]?.id;
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  function select(id: string, focus = false) {
    window.history.replaceState(null, "", `#${id}`);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    if (focus) tabRefs.current[id]?.focus();
  }

  function onKeyDown(e: React.KeyboardEvent, index: number) {
    const rtl = document.documentElement.dir === "rtl";
    const step = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 }[e.key];
    let next: number | undefined;
    if (step) next = (index + step + items.length) % items.length;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = items.length - 1;
    const target = next === undefined ? undefined : items[next];
    if (!target) return;
    e.preventDefault();
    select(target.id, true);
  }

  return (
    <div className={cn("flex flex-col gap-4", className)}>
      <div role="tablist" aria-label={label} className="flex gap-1 overflow-x-auto overflow-y-hidden border-b [scrollbar-width:none]">
        {items.map((item, index) => {
          const selected = item.id === active;
          return (
            <button
              key={item.id}
              ref={(el) => {
                tabRefs.current[item.id] = el;
              }}
              type="button"
              role="tab"
              id={`${baseId}-tab-${item.id}`}
              aria-controls={`${baseId}-panel-${item.id}`}
              aria-selected={selected}
              tabIndex={selected ? 0 : -1}
              onClick={() => select(item.id)}
              onKeyDown={(e) => onKeyDown(e, index)}
              className={cn(
                "-mb-px flex items-center gap-2 whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                selected
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:border-border hover:text-foreground",
              )}
            >
              {item.label}
              {item.indicator}
            </button>
          );
        })}
      </div>
      {items.map((item) => (
        <div
          key={item.id}
          role="tabpanel"
          id={`${baseId}-panel-${item.id}`}
          aria-labelledby={`${baseId}-tab-${item.id}`}
          hidden={item.id !== active}
          tabIndex={0}
          className="focus-visible:outline-none"
        >
          {item.content}
        </div>
      ))}
    </div>
  );
}
