"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { createDonorAction, updateDonorAction, type FormState } from "@/features/donors/actions";
import { DonorFields, type AreaOption } from "@/features/donors/components/donor-fields";
import {
  FormAlert,
  FormSection,
  SubmitButton,
  fieldErrorsOf,
  useFieldError,
  useFocusFirstError,
} from "@/components/shared/form-kit";
import { Checkbox, choiceCardClass } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";

type Props = { areas: readonly AreaOption[]; today: string } & (
  | { mode: "create" }
  | { mode: "edit"; donorId: string; defaults: Record<string, string> }
);

/** Staff entry (W2) and edit. Consent capture only on create; re-grants happen on the profile. */
export function DonorForm(props: Props) {
  const t = useTranslations("donors");
  const tCommon = useTranslations("common");
  const fieldError = useFieldError();
  const [state, formAction] = useActionState<FormState, FormData>(
    props.mode === "create" ? createDonorAction : updateDonorAction,
    null,
  );
  const consentError = fieldErrorsOf(state, "consentRegistry")?.[0];
  const checkCard = cn(choiceCardClass, "items-start leading-relaxed");
  const formRef = useFocusFirstError(state);

  return (
    <form ref={formRef} action={formAction} className="flex max-w-3xl flex-col gap-5" noValidate>
      {props.mode === "edit" ? <input type="hidden" name="donorId" value={props.donorId} /> : null}
      <DonorFields
        state={state}
        areas={props.areas}
        today={props.today}
        defaults={props.mode === "edit" ? props.defaults : undefined}
      />

      {props.mode === "edit" ? (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900">
          {t("phoneChangeWarning")}
        </p>
      ) : (
        <FormSection id="section-staff-consent" title={t("consent.title")}>
          <div className="flex flex-col gap-2">
            <label className={cn(checkCard, consentError && "border-destructive")}>
              <Checkbox
                name="consentRegistry"
                defaultChecked={state?.values?.consentRegistry === "on"}
                aria-invalid={Boolean(consentError)}
                className="mt-0.5"
              />
              <span>{t("staffConsentRegistry")}</span>
            </label>
            {consentError ? <p className="text-sm text-destructive">{fieldError(consentError)}</p> : null}
          </div>
          <label className={checkCard}>
            <Checkbox name="consentContact" defaultChecked={state?.values?.consentContact === "on"} className="mt-0.5" />
            <span>{t("staffConsentContact")}</span>
          </label>
          <label className={cn(checkCard, "border-dashed")}>
            <Checkbox name="verifyNow" defaultChecked={state?.values?.verifyNow === "on"} className="mt-0.5" />
            <span>{t("verifyNow")}</span>
          </label>
        </FormSection>
      )}

      {/* On create, CONFLICT can only mean a duplicate phone; on edit it may be a concurrent change. */}
      <FormAlert state={state} messages={{ CONFLICT: props.mode === "create" ? t("duplicatePhone") : t("editConflict") }} />
      <SubmitButton size="lg" className="self-start" pendingLabel={tCommon("saving")}>
        {tCommon("save")}
      </SubmitButton>
    </form>
  );
}
