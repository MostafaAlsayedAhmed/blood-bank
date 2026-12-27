"use client";

import { useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { useTranslations } from "next-intl";
import { Button, type ButtonProps } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import type { ActionResult } from "@/lib/action-result";

type FormStateLike = (ActionResult<unknown> & { values?: Record<string, string> }) | null;

/** Field-level messages arrive as keys under "fieldErrors"; unknown keys fall back to "invalid". */
export function useFieldError() {
  const t = useTranslations("fieldErrors");
  return (key: string) => (t.has(key) ? t(key) : t("invalid"));
}

/**
 * After a failed submission, moves focus to the first field with an error so
 * people on long forms (and screen-reader users) land on what needs fixing.
 */
export function useFocusFirstError(state: FormStateLike) {
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (!state || state.ok || !state.fieldErrors) return;
    const target = formRef.current?.querySelector<HTMLElement>(
      '[aria-invalid="true"], [aria-describedby$="-error"], fieldset[aria-describedby]',
    );
    if (!target) return;
    const focusable = target.matches("fieldset") ? target.querySelector<HTMLElement>("input") : target;
    focusable?.focus({ preventScroll: true });
    target.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [state]);
  return formRef;
}

export function fieldErrorsOf(state: FormStateLike, name: string): string[] | undefined {
  return state && !state.ok ? state.fieldErrors?.[name] : undefined;
}

export function valueOf(state: FormStateLike, name: string, fallback = ""): string {
  return state?.values?.[name] ?? fallback;
}

type FieldProps = {
  id: string;
  label: string;
  hint?: string;
  optional?: boolean;
  errors?: string[];
  className?: string;
  children: (aria: { id: string; "aria-invalid": boolean; "aria-describedby"?: string }) => React.ReactNode;
};

/** Label + control + hint + error, wired with aria-describedby so errors are announced. */
export function Field({ id, label, hint, optional, errors, className, children }: FieldProps) {
  const t = useTranslations("common");
  const message = useFieldError();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = errors?.length ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <Label htmlFor={id}>
        {label}
        {optional ? <span className="ms-1 text-xs font-normal text-muted-foreground">({t("optional")})</span> : null}
      </Label>
      {children({ id, "aria-invalid": Boolean(errorId), "aria-describedby": describedBy })}
      {hint ? (
        <p id={hintId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {errorId ? (
        <p id={errorId} className="text-sm text-destructive">
          {message(errors?.[0] ?? "invalid")}
        </p>
      ) : null}
    </div>
  );
}

/** A titled card grouping related fields of a long form. */
export function FormSection({
  id,
  title,
  description,
  className,
  children,
}: {
  id: string;
  title: string;
  description?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section aria-labelledby={id} className={cn("flex flex-col gap-5 rounded-2xl border bg-card p-5 shadow-xs sm:p-6", className)}>
      <div className="flex flex-col gap-1">
        <h2 id={id} className="text-base font-bold">
          {title}
        </h2>
        {description ? <div className="text-sm text-muted-foreground">{description}</div> : null}
      </div>
      {children}
    </section>
  );
}

/** Radio group laid out as tappable cards, with its own legend and error. */
export function ChoiceFieldset({
  legend,
  error,
  errorId,
  className,
  children,
}: {
  legend: string;
  error?: string;
  errorId: string;
  className?: string;
  children: React.ReactNode;
}) {
  const message = useFieldError();
  return (
    <fieldset aria-describedby={error ? errorId : undefined} className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-medium">{legend}</legend>
      <div className={cn("grid gap-2 sm:grid-cols-3", className)}>{children}</div>
      {error ? (
        <p id={errorId} className="text-sm text-destructive">
          {message(error)}
        </p>
      ) : null}
    </fieldset>
  );
}

/** Form-level outcome. Validation errors are shown per field, so only a summary appears here. */
export function FormAlert({ state, messages }: { state: FormStateLike; messages?: Partial<Record<string, string>> }) {
  const t = useTranslations("errors");
  if (!state || state.ok) return null;
  const text = messages?.[state.error] ?? t(state.error);
  return <AlertText>{text}</AlertText>;
}

export function AlertText({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 px-3.5 py-2.5 text-sm text-destructive">
      {children}
    </p>
  );
}

export function SubmitButton({ children, pendingLabel, ...props }: ButtonProps & { pendingLabel?: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} aria-busy={pending} {...props}>
      {pending && pendingLabel ? pendingLabel : children}
    </Button>
  );
}
