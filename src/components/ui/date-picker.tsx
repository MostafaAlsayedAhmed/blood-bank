"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { DayPicker, type Matcher } from "react-day-picker";
import { arEG, enUS } from "react-day-picker/locale";
import "react-day-picker/style.css";
import { fieldControlClass, Input } from "@/components/ui/input";
import { RTL_LOCALES } from "@/i18n/config";
import { cn } from "@/lib/utils";

type ControlProps = {
  id: string;
  name: string;
  /** ISO "YYYY-MM-DD" (DatePicker) or "YYYY-MM" (MonthPicker). */
  defaultValue?: string;
  min?: string;
  max?: string;
  required?: boolean;
  placeholder?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
};

const noopSubscribe = () => () => {};

/**
 * False during SSR and hydration, true afterwards. Before hydration the pickers
 * render a native input, so the public form still submits without JavaScript.
 */
function useHydrated(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}

/** Open/close state for a popover anchored to a trigger: closes on outside press and Escape. */
function usePopover() {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function close() {
    setOpen(false);
    triggerRef.current?.focus();
  }

  return { open, setOpen, close, rootRef, triggerRef };
}

/** ISO date ↔ local-midnight Date, so the calendar never shifts a day across time zones. */
function isoToDate(value: string | undefined): Date | undefined {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const [y, m, d] = value.split("-").map(Number) as [number, number, number];
  return new Date(y, m - 1, d);
}

function dateToIso(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function CalendarIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className="size-[1.125rem] shrink-0 text-muted-foreground">
      <rect x="3" y="4.5" width="14" height="12.5" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
      <path d="M3 8.5h14M7 2.75v3.5M13 2.75v3.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/** Points to the inline end ("next") in LTR; callers rotate it for direction. */
function Chevron({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className={cn("size-4", className)}>
      <path d="M7.5 5l5 5-5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

type TriggerProps = {
  id: string;
  open: boolean;
  popupId: string;
  text: string | null;
  placeholder: string;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
  onToggle: () => void;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
};

/** The whole field is one button, so a press anywhere on it opens the picker. */
function Trigger({ id, open, popupId, text, placeholder, triggerRef, onToggle, ...aria }: TriggerProps) {
  return (
    <button
      ref={triggerRef}
      id={id}
      type="button"
      onClick={onToggle}
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-controls={open ? popupId : undefined}
      aria-describedby={aria["aria-describedby"]}
      className={cn(
        fieldControlClass,
        "flex h-11 cursor-pointer items-center gap-2 px-3.5 text-start",
        aria["aria-invalid"] && "border-destructive bg-destructive/[0.03]",
        open && "border-primary ring-4 ring-primary/15",
      )}
    >
      <span className={cn("flex-1 truncate", !text && "text-muted-foreground/70")}>{text ?? placeholder}</span>
      <CalendarIcon />
    </button>
  );
}

const popupClass =
  "absolute start-0 top-full z-50 mt-2 max-w-[calc(100vw-2rem)] rounded-2xl border bg-card p-3 text-card-foreground shadow-xl shadow-foreground/10";

/** Single-date picker that follows the page direction (RTL for Arabic) and locale. */
export function DatePicker({ id, name, defaultValue = "", min, max, required, placeholder, ...aria }: ControlProps) {
  const hydrated = useHydrated();
  const locale = useLocale();
  const format = useFormatter();
  const t = useTranslations("common");
  const popupId = useId();
  const [value, setValue] = useState(defaultValue);
  const { open, setOpen, close, rootRef, triggerRef } = usePopover();

  if (!hydrated) {
    return <Input {...aria} id={id} name={name} type="date" required={required} min={min} max={max} defaultValue={defaultValue} />;
  }

  const rtl = RTL_LOCALES.has(locale);
  const selected = isoToDate(value);
  const minDate = isoToDate(min);
  const maxDate = isoToDate(max);
  const disabled: Matcher[] = [];
  if (minDate) disabled.push({ before: minDate });
  if (maxDate) disabled.push({ after: maxDate });
  const now = new Date();
  const initialMonth = selected ?? (maxDate && maxDate < now ? maxDate : minDate && minDate > now ? minDate : now);
  const text = selected ? format.dateTime(new Date(`${value}T00:00:00Z`), { dateStyle: "long", timeZone: "UTC" }) : null;

  return (
    <div ref={rootRef} className="relative">
      <input type="hidden" name={name} value={value} />
      <Trigger
        {...aria}
        id={id}
        open={open}
        popupId={popupId}
        text={text}
        placeholder={placeholder ?? t("chooseDate")}
        triggerRef={triggerRef}
        onToggle={() => setOpen((o) => !o)}
      />
      {open ? (
        <div id={popupId} role="dialog" aria-label={placeholder ?? t("chooseDate")} className={popupClass}>
          <DayPicker
            className="rdp-themed"
            mode="single"
            selected={selected}
            onSelect={(date: Date | undefined) => {
              if (!date) return;
              setValue(dateToIso(date));
              close();
            }}
            locale={rtl ? arEG : enUS}
            dir={rtl ? "rtl" : "ltr"}
            // Egypt's week starts on Saturday.
            weekStartsOn={6}
            captionLayout="dropdown"
            startMonth={minDate ?? new Date(now.getFullYear() - 120, 0)}
            endMonth={maxDate ?? new Date(now.getFullYear() + 5, 11)}
            defaultMonth={initialMonth}
            disabled={disabled}
            autoFocus
          />
          {value && !required ? (
            <div className="mt-2 flex justify-end border-t pt-2">
              <button
                type="button"
                onClick={() => {
                  setValue("");
                  close();
                }}
                className="rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                {t("clear")}
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/** Month picker ("YYYY-MM"): a year stepper over a 3×4 grid of months. */
export function MonthPicker({ id, name, defaultValue = "", min, max, required, placeholder, ...aria }: ControlProps) {
  const hydrated = useHydrated();
  const locale = useLocale();
  const format = useFormatter();
  const t = useTranslations("common");
  const popupId = useId();
  const [value, setValue] = useState(defaultValue);
  const { open, setOpen, close, rootRef, triggerRef } = usePopover();
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(() => Number((defaultValue || max || "").slice(0, 4)) || currentYear);

  if (!hydrated) {
    return <Input {...aria} id={id} name={name} type="month" required={required} min={min} max={max} defaultValue={defaultValue} />;
  }

  const rtl = RTL_LOCALES.has(locale);
  const minYear = Number(min?.slice(0, 4)) || currentYear - 80;
  const maxYear = Number(max?.slice(0, 4)) || currentYear + 5;
  const monthDate = (y: number, m: number) => new Date(Date.UTC(y, m, 1));
  const text = /^\d{4}-\d{2}$/.test(value)
    ? format.dateTime(monthDate(Number(value.slice(0, 4)), Number(value.slice(5, 7)) - 1), {
        year: "numeric",
        month: "long",
        timeZone: "UTC",
      })
    : null;
  const navButton =
    "flex size-9 items-center justify-center rounded-lg text-primary hover:bg-muted disabled:pointer-events-none disabled:opacity-40";

  return (
    <div ref={rootRef} className="relative">
      <input type="hidden" name={name} value={value} />
      <Trigger
        {...aria}
        id={id}
        open={open}
        popupId={popupId}
        text={text}
        placeholder={placeholder ?? t("chooseMonth")}
        triggerRef={triggerRef}
        onToggle={() => setOpen((o) => !o)}
      />
      {open ? (
        <div
          id={popupId}
          role="dialog"
          aria-label={placeholder ?? t("chooseMonth")}
          dir={rtl ? "rtl" : "ltr"}
          className={cn(popupClass, "w-72")}
        >
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              className={navButton}
              onClick={() => setYear((y) => y - 1)}
              disabled={year <= minYear}
              aria-label={`${t("year")} ${format.number(year - 1, { useGrouping: false })}`}
            >
              <Chevron className="rotate-180 rtl:rotate-0" />
            </button>
            <span className="text-sm font-bold" aria-live="polite">
              {format.number(year, { useGrouping: false })}
            </span>
            <button
              type="button"
              className={navButton}
              onClick={() => setYear((y) => y + 1)}
              disabled={year >= maxYear}
              aria-label={`${t("year")} ${format.number(year + 1, { useGrouping: false })}`}
            >
              <Chevron className="rtl:rotate-180" />
            </button>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {Array.from({ length: 12 }, (_, m) => {
              const iso = `${year}-${String(m + 1).padStart(2, "0")}`;
              const outOfRange = (min && iso < min) || (max && iso > max);
              const isSelected = iso === value;
              return (
                <button
                  key={iso}
                  type="button"
                  disabled={Boolean(outOfRange)}
                  aria-pressed={isSelected}
                  onClick={() => {
                    setValue(iso);
                    close();
                  }}
                  className={cn(
                    "h-10 rounded-lg text-sm font-medium transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-35",
                    isSelected && "bg-primary text-primary-foreground hover:bg-primary-hover",
                  )}
                >
                  {format.dateTime(monthDate(year, m), { month: "short", timeZone: "UTC" })}
                </button>
              );
            })}
          </div>
          {value && !required ? (
            <div className="mt-2 flex justify-end border-t pt-2">
              <button
                type="button"
                onClick={() => {
                  setValue("");
                  close();
                }}
                className="rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                {t("clear")}
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
