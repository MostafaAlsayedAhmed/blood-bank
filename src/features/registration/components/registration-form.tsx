"use client";

import { useActionState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { registerAction, type RegistrationState } from "@/features/registration/actions";
import { TurnstileWidget } from "@/features/registration/components/turnstile-widget";
import { DonorFields, type AreaOption } from "@/features/donors/components/donor-fields";
import {
  AlertText,
  FormAlert,
  FormSection,
  SubmitButton,
  fieldErrorsOf,
  useFieldError,
  useFocusFirstError,
} from "@/components/shared/form-kit";
import { Checkbox, choiceCardClass } from "@/components/ui/checkbox";
import { HONEYPOT_FIELD } from "@/domain/donor/schemas";
import { cn } from "@/lib/utils";

type Props = {
  areas: readonly AreaOption[];
  today: string;
  /** Cloudflare Turnstile site key; the widget is omitted when not configured (development). */
  turnstileSiteKey: string | null;
};

/**
 * Public form (W1). Progressive enhancement: a plain form posting to a Server
 * Action, so the fields work before JavaScript loads on weak phones (spec §8).
 * The Turnstile check itself needs JavaScript.
 */
export function RegistrationForm({ areas, today, turnstileSiteKey }: Props) {
  const t = useTranslations("register");
  const tNotice = useTranslations("privacyNotice");
  const fieldError = useFieldError();
  const [state, formAction] = useActionState<RegistrationState, FormData>(registerAction, null);
  const consentError = fieldErrorsOf(state, "consentRegistry")?.[0];
  const outcome = state?.ok ? state.data : null;
  const formRef = useFocusFirstError(state);

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-5" noValidate>
      <DonorFields state={state} areas={areas} today={today} publicForm />

      <FormSection
        id="section-consent"
        title={t("consentHeading")}
        description={
          <>
            {t("consentIntro")}{" "}
            <Link href="/privacy" target="_blank" className="font-semibold text-primary underline underline-offset-4">
              {t("privacyLink")}
            </Link>
          </>
        }
      >
        {/* Two separate, unticked consents (spec D13). */}
        <div className="flex flex-col gap-2">
          <label className={cn(choiceCardClass, "items-start leading-relaxed", consentError && "border-destructive")}>
            <Checkbox
              name="consentRegistry"
              defaultChecked={state?.values?.consentRegistry === "on"}
              aria-invalid={Boolean(consentError)}
              aria-describedby={consentError ? "consentRegistry-error" : undefined}
              className="mt-0.5"
            />
            <span>{tNotice("consentRegistry")}</span>
          </label>
          {consentError ? (
            <p id="consentRegistry-error" className="text-sm text-destructive">
              {fieldError(consentError)}
            </p>
          ) : null}
        </div>
        <label className={cn(choiceCardClass, "items-start leading-relaxed")}>
          <Checkbox name="consentContact" defaultChecked={state?.values?.consentContact === "on"} className="mt-0.5" />
          <span>{tNotice("consentContact")}</span>
        </label>
      </FormSection>

      {/* Honeypot: hidden from people and assistive tech; bots tend to fill it. */}
      <div aria-hidden="true" className="pointer-events-none absolute h-px w-px overflow-hidden opacity-0 [clip:rect(0,0,0,0)]">
        <label htmlFor={HONEYPOT_FIELD}>{t("honeypot")}</label>
        <input id={HONEYPOT_FIELD} name={HONEYPOT_FIELD} type="text" tabIndex={-1} autoComplete="off" />
      </div>

      {turnstileSiteKey ? (
        <div role="group" aria-label={t("humanCheck")} className="flex flex-col gap-2">
          <TurnstileWidget siteKey={turnstileSiteKey} resetSignal={state} />
          {outcome === "captchaFailed" ? <p className="text-sm text-destructive">{fieldError("captchaFailed")}</p> : null}
        </div>
      ) : null}

      {outcome === "throttled" ? <AlertText>{t("throttled")}</AlertText> : null}
      <FormAlert state={state} messages={{ INTERNAL: t("unavailable") }} />

      <SubmitButton size="lg" className="h-12 w-full text-base" pendingLabel={t("submitting")}>
        {t("submit")}
      </SubmitButton>
    </form>
  );
}
