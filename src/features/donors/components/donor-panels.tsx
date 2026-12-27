"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Field, fieldErrorsOf } from "@/components/shared/form-kit";
import { Button, type ButtonProps } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { Dialog } from "@/components/ui/dialog";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ActionForm } from "@/features/donors/components/action-form";
import {
  addNoteAction,
  clearReviewAction,
  correctEligibilityAction,
  deactivateDonorAction,
  grantConsentAction,
  reactivateDonorAction,
  recordEligibilityAction,
  rejectDonorAction,
  reopenDonorAction,
  revokeVerificationAction,
  setAvailabilityAction,
  verifyDonorAction,
  withdrawConsentAction,
  type FormState,
} from "@/features/donors/actions";
import {
  AVAILABILITIES,
  MANUAL_INACTIVE_REASONS,
  REJECTION_REASONS,
  type ActivityStatus,
  type Availability,
  type ConsentPurpose,
  type EligibilityStatus,
  type VerificationStatus,
} from "@/domain/donor/enums";
import { NOTE_MAX } from "@/domain/donor/schemas";
import { isoNextDay, todayIn } from "@/domain/dates";
import { APP_TIME_ZONE } from "@/i18n/config";

/** First selectable day for "until" dates; the server re-checks against hospital time. */
function tomorrow(): string {
  return isoNextDay(todayIn(APP_TIME_ZONE));
}

/** A trigger button that opens a modal holding one Server Action form; the modal closes on success. */
function ActionDialog(props: {
  label: string;
  title?: string;
  /** Consequence shown before submitting; replaces the inline two-step confirmation. */
  warning?: string;
  description?: string;
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  donorId: string;
  submitLabel?: string;
  variant?: ButtonProps["variant"];
  triggerVariant?: ButtonProps["variant"];
  children?: (state: FormState) => React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <Button size="sm" variant={props.triggerVariant ?? props.variant} onClick={() => setOpen(true)}>
        {props.label}
      </Button>
      <Dialog
        open={open}
        onClose={close}
        title={props.title ?? props.label}
        description={props.warning ?? props.description}
        tone={props.warning ? "destructive" : "default"}
      >
        <ActionForm
          action={props.action}
          donorId={props.donorId}
          submitLabel={props.submitLabel ?? props.label}
          variant={props.variant}
          onSuccess={close}
          onCancel={close}
        >
          {props.children}
        </ActionForm>
      </Dialog>
    </>
  );
}

// ─── Verification (W3) ───────────────────────────────────────────────────────

export function VerificationActions(props: {
  donorId: string;
  status: VerificationStatus;
  needsReview: boolean;
  canVerify: boolean;
  canAdmin: boolean;
}) {
  const t = useTranslations("donors.verification");
  const tEnum = useTranslations("enums");
  const { donorId, status } = props;
  const showDecision = props.canVerify && status === "PENDING";
  const showClearReview = props.canVerify && props.needsReview && status !== "PENDING";
  const showAdmin = props.canAdmin && (status === "REJECTED" || status === "VERIFIED");
  if (!showDecision && !showClearReview && !showAdmin) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {showDecision ? (
        <>
          <ActionDialog action={verifyDonorAction} donorId={donorId} label={t("verify")} description={t("verifyHelp")}>
            {(state) => (
              <Field id={`verify-note-${donorId}`} label={t("note")} optional errors={fieldErrorsOf(state, "note")}>
                {(aria) => <Textarea {...aria} name="note" maxLength={NOTE_MAX} rows={3} />}
              </Field>
            )}
          </ActionDialog>
          <ActionDialog
            action={rejectDonorAction}
            donorId={donorId}
            label={t("reject")}
            warning={t("rejectConfirm")}
            variant="destructive"
            triggerVariant="outline"
          >
            {(state) => (
              <>
                <Field id={`reject-reason-${donorId}`} label={t("reason")} errors={fieldErrorsOf(state, "reason")}>
                  {(aria) => (
                    <Select {...aria} name="reason" required defaultValue="">
                      <option value="" disabled>
                        —
                      </option>
                      {REJECTION_REASONS.map((r) => (
                        <option key={r} value={r}>
                          {tEnum(`rejectionReason.${r}`)}
                        </option>
                      ))}
                    </Select>
                  )}
                </Field>
                <Field id={`reject-note-${donorId}`} label={t("note")} optional errors={fieldErrorsOf(state, "note")}>
                  {(aria) => <Textarea {...aria} name="note" maxLength={NOTE_MAX} rows={3} />}
                </Field>
              </>
            )}
          </ActionDialog>
        </>
      ) : null}

      {showClearReview ? (
        <ActionDialog
          action={clearReviewAction}
          donorId={donorId}
          label={t("clearReview")}
          description={t("clearReviewHelp")}
          variant="secondary"
        />
      ) : null}

      {showAdmin ? (
        <ActionDialog
          action={status === "REJECTED" ? reopenDonorAction : revokeVerificationAction}
          donorId={donorId}
          label={status === "REJECTED" ? t("reopen") : t("revoke")}
          variant={status === "REJECTED" ? "default" : "destructive"}
          triggerVariant="outline"
        >
          {(state) => (
            <Field id={`admin-note-${donorId}`} label={t("adminReason")} errors={fieldErrorsOf(state, "note")}>
              {(aria) => <Textarea {...aria} name="note" required maxLength={NOTE_MAX} rows={3} />}
            </Field>
          )}
        </ActionDialog>
      ) : null}
    </div>
  );
}

// ─── Eligibility (W4) ────────────────────────────────────────────────────────

function EligibilityFields({ state, targets }: { state: FormState; targets: readonly EligibilityStatus[] }) {
  const t = useTranslations("donors.eligibility");
  const tEnum = useTranslations("enums");
  const [target, setTarget] = useState<string>("");
  return (
    <>
      <Field id="eligibility-status" label={t("status")} errors={fieldErrorsOf(state, "status")}>
        {(aria) => (
          <Select {...aria} name="status" required value={target} onChange={(e) => setTarget(e.target.value)}>
            <option value="" disabled>
              —
            </option>
            {targets.map((s) => (
              <option key={s} value={s}>
                {tEnum(`eligibilityStatus.${s}`)}
              </option>
            ))}
          </Select>
        )}
      </Field>
      {target === "TEMPORARILY_INELIGIBLE" ? (
        <Field id="eligibility-until" label={t("until")} errors={fieldErrorsOf(state, "until")}>
          {(aria) => <DatePicker {...aria} name="until" required min={tomorrow()} />}
        </Field>
      ) : null}
      <Field id="eligibility-note" label={t("note")} optional={target === "ELIGIBLE"} hint={t("noteHint")} errors={fieldErrorsOf(state, "note")}>
        {(aria) => <Textarea {...aria} name="note" maxLength={NOTE_MAX} rows={3} />}
      </Field>
    </>
  );
}

export function EligibilityForm(props: {
  donorId: string;
  current: EligibilityStatus;
  targets: readonly EligibilityStatus[];
  canRecord: boolean;
  canCorrect: boolean;
}) {
  const t = useTranslations("donors.eligibility");
  const recordTargets = props.targets.filter((s) => s !== "UNASSESSED");

  if (props.current === "PERMANENTLY_INELIGIBLE") {
    if (!props.canCorrect) return null;
    return (
      <ActionDialog
        action={correctEligibilityAction}
        donorId={props.donorId}
        label={t("correct")}
        description={t("correctHelp")}
        triggerVariant="outline"
      >
        {(state) => (
          <Field id="eligibility-correct-note" label={t("note")} errors={fieldErrorsOf(state, "note")}>
            {(aria) => <Textarea {...aria} name="note" required maxLength={NOTE_MAX} rows={3} />}
          </Field>
        )}
      </ActionDialog>
    );
  }
  if (!props.canRecord) return null;
  if (recordTargets.length === 0) return <p className="text-sm text-muted-foreground">{t("noTransitions")}</p>;

  return (
    <ActionDialog action={recordEligibilityAction} donorId={props.donorId} label={t("record")}>
      {(state) => <EligibilityFields state={state} targets={recordTargets} />}
    </ActionDialog>
  );
}

// ─── Availability and activity ───────────────────────────────────────────────

function AvailabilityFields({ state, current }: { state: FormState; current: Availability }) {
  const t = useTranslations("donors.availability");
  const tEnum = useTranslations("enums");
  const [value, setValue] = useState<string>(current);
  return (
    <>
      <Field id="availability" label={t("title")} errors={fieldErrorsOf(state, "availability")}>
        {(aria) => (
          <Select {...aria} name="availability" value={value} onChange={(e) => setValue(e.target.value)}>
            {AVAILABILITIES.map((a) => (
              <option key={a} value={a}>
                {tEnum(`availability.${a}`)}
              </option>
            ))}
          </Select>
        )}
      </Field>
      {value === "UNAVAILABLE" ? (
        <Field id="unavailableUntil" label={t("until")} errors={fieldErrorsOf(state, "unavailableUntil")}>
          {(aria) => <DatePicker {...aria} name="unavailableUntil" min={tomorrow()} />}
        </Field>
      ) : null}
    </>
  );
}

export function AvailabilityForm({ donorId, current }: { donorId: string; current: Availability }) {
  const t = useTranslations("donors.availability");
  return (
    <ActionDialog action={setAvailabilityAction} donorId={donorId} label={t("set")} variant="secondary">
      {(state) => <AvailabilityFields state={state} current={current} />}
    </ActionDialog>
  );
}

export function ActivityForm(props: { donorId: string; status: ActivityStatus; canReactivate: boolean }) {
  const t = useTranslations("donors.activity");
  const tEnum = useTranslations("enums");
  if (props.status === "INACTIVE") {
    return props.canReactivate ? (
      <ActionDialog action={reactivateDonorAction} donorId={props.donorId} label={t("reactivate")} variant="secondary" />
    ) : (
      <p className="text-sm text-muted-foreground">{t("reactivateBlocked")}</p>
    );
  }
  return (
    <ActionDialog
      action={deactivateDonorAction}
      donorId={props.donorId}
      label={t("deactivate")}
      warning={t("deactivateConfirm")}
      variant="destructive"
      triggerVariant="outline"
    >
      {(state) => (
        <Field id="inactive-reason" label={t("reason")} errors={fieldErrorsOf(state, "reason")}>
          {(aria) => (
            <Select {...aria} name="reason" required defaultValue="">
              <option value="" disabled>
                —
              </option>
              {MANUAL_INACTIVE_REASONS.map((r) => (
                <option key={r} value={r}>
                  {tEnum(`inactiveReason.${r}`)}
                </option>
              ))}
            </Select>
          )}
        </Field>
      )}
    </ActionDialog>
  );
}

// ─── Consent (W9) ────────────────────────────────────────────────────────────

export function ConsentAction(props: {
  donorId: string;
  purpose: ConsentPurpose;
  purposeLabel: string;
  active: boolean;
  canWithdraw: boolean;
  canGrant: boolean;
}) {
  const t = useTranslations("donors.consent");
  const hidden = () => <input type="hidden" name="purpose" value={props.purpose} />;
  if (props.active && props.canWithdraw) {
    return (
      <ActionDialog
        action={withdrawConsentAction}
        donorId={props.donorId}
        label={t("withdraw")}
        title={`${t("withdraw")} · ${props.purposeLabel}`}
        warning={t("withdrawConfirm")}
        variant="destructive"
        triggerVariant="outline"
      >
        {hidden}
      </ActionDialog>
    );
  }
  if (!props.active && props.canGrant) {
    return (
      <ActionDialog
        action={grantConsentAction}
        donorId={props.donorId}
        label={t("grant")}
        title={`${t("grant")} · ${props.purposeLabel}`}
        description={t("grantHelp")}
        variant="secondary"
      >
        {hidden}
      </ActionDialog>
    );
  }
  return null;
}

// ─── Notes ───────────────────────────────────────────────────────────────────

/** Inline composer: notes are frequent, short and harmless, so they skip the modal. */
export function NoteForm({ donorId }: { donorId: string }) {
  const t = useTranslations("donors.notes");
  const [key, setKey] = useState(0);
  return (
    <ActionForm key={key} action={addNoteAction} donorId={donorId} submitLabel={t("add")} variant="secondary" onSuccess={() => setKey((k) => k + 1)}>
      {(state) => (
        <Field id="note-body" label={t("body")} errors={fieldErrorsOf(state, "body")}>
          {(aria) => <Textarea {...aria} name="body" required maxLength={NOTE_MAX} rows={3} />}
        </Field>
      )}
    </ActionForm>
  );
}
