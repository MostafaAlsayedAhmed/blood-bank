"use client";

import { useEffect, useId, useRef } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: React.ReactNode;
  tone?: "default" | "destructive";
  children: React.ReactNode;
};

/**
 * Modal built on the native <dialog>: focus trap, Escape and top-layer stacking come from the browser.
 * Content mounts only while open, so each opening starts from a fresh form state.
 */
export function Dialog({ open, onClose, title, description, tone = "default", children }: Props) {
  const t = useTranslations("common");
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onClose={onClose}
      // The inner panel fills the dialog, so a click whose target is the dialog itself landed on the backdrop.
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      // Visible overflow lets the date-picker popover extend past the panel instead of scrolling inside it.
      className="m-auto w-[min(32rem,calc(100vw-2rem))] overflow-visible rounded-2xl border bg-card p-0 text-card-foreground shadow-xl backdrop:bg-foreground/40 backdrop:backdrop-blur-[2px]"
    >
      {open ? (
        <div className="flex flex-col gap-4 p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <h2 id={titleId} className="text-base font-bold leading-tight">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label={t("close")}
              className="-m-1.5 rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true" focusable="false" className="size-4">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </div>
          {description ? (
            <div
              id={descriptionId}
              className={cn(
                "text-sm",
                tone === "destructive"
                  ? "rounded-xl border border-destructive/30 bg-destructive/5 px-3.5 py-2.5 text-destructive"
                  : "text-muted-foreground",
              )}
            >
              {description}
            </div>
          ) : null}
          {children}
        </div>
      ) : null}
    </dialog>
  );
}
