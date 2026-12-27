"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Radio, choiceCardClass } from "@/components/ui/checkbox";
import { DatePicker, MonthPicker } from "@/components/ui/date-picker";
import { ChoiceFieldset, Field, FormSection, fieldErrorsOf, valueOf } from "@/components/shared/form-kit";
import { BLOOD_GROUPS, bloodGroupLabel } from "@/domain/blood-group";
import { isoYearsBefore } from "@/domain/dates";
import { CONTACT_METHODS, DONATED_BEFORE } from "@/domain/donor/enums";
import { MIN_REGISTRATION_AGE_YEARS, publicDateOfBirthBounds } from "@/domain/donor/schemas";
import type { ActionResult } from "@/lib/action-result";

export type AreaOption = { id: string; name: string };

type Props = {
  state: (ActionResult<unknown> & { values?: Record<string, string> }) | null;
  areas: readonly AreaOption[];
  /** Today's ISO date in the hospital time zone; bounds the date pickers. */
  today: string;
  /** Public form: date of birth limited to the public registration age range. */
  publicForm?: boolean;
  /** Initial values (edit form); state.values win after a failed submission. */
  defaults?: Partial<Record<string, string>>;
};

/**
 * Donor detail fields shared by public registration, staff entry and staff edit,
 * so all three validate against the same schema fields (spec §8).
 */
export function DonorFields({ state, areas, today, publicForm = false, defaults = {} }: Props) {
  const t = useTranslations("register");
  const tEnum = useTranslations("enums");
  const value = (name: string) => valueOf(state, name, defaults[name] ?? "");
  const errors = (name: string) => fieldErrorsOf(state, name);
  const [donatedBefore, setDonatedBefore] = useState(value("donatedBefore"));
  const dobBounds = publicForm ? publicDateOfBirthBounds(today) : { min: undefined, max: isoYearsBefore(today, MIN_REGISTRATION_AGE_YEARS) };

  return (
    <>
      <FormSection id="section-personal" title={t("sectionPersonal")}>
        <Field id="fullName" label={t("fullName")} errors={errors("fullName")}>
          {(aria) => (
            <Input {...aria} name="fullName" autoComplete="name" required maxLength={120} defaultValue={value("fullName")} />
          )}
        </Field>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="phone" label={t("phone")} hint={t("phoneHint")} errors={errors("phone")}>
            {(aria) => (
              <Input
                {...aria}
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                required
                dir="ltr"
                className="rtl:text-right"
                defaultValue={value("phone")}
              />
            )}
          </Field>

          <Field
            id="dateOfBirth"
            label={t("dateOfBirth")}
            hint={publicForm ? t("dateOfBirthHint") : undefined}
            errors={errors("dateOfBirth")}
          >
            {(aria) => (
              // Re-keyed so a failed submission's echoed value replaces the picker's own state.
              <DatePicker
                key={value("dateOfBirth")}
                {...aria}
                name="dateOfBirth"
                required
                min={dobBounds.min}
                max={dobBounds.max}
                defaultValue={value("dateOfBirth")}
              />
            )}
          </Field>
        </div>
      </FormSection>

      <FormSection id="section-donation" title={t("sectionDonation")}>
        <Field id="bloodGroup" label={t("bloodGroup")} hint={t("bloodGroupHint")} errors={errors("bloodGroup")}>
          {(aria) => (
            // React 19 form reset does not restore a select's defaultValue; re-keying remounts it.
            <Select key={value("bloodGroup")} {...aria} name="bloodGroup" required defaultValue={value("bloodGroup")}>
              <option value="" disabled>
                —
              </option>
              <option value="UNKNOWN">{tEnum("bloodGroupUnknown")}</option>
              {BLOOD_GROUPS.map((g) => (
                <option key={g} value={g}>
                  {bloodGroupLabel(g)}
                </option>
              ))}
            </Select>
          )}
        </Field>

        <ChoiceFieldset legend={t("donatedBefore")} error={errors("donatedBefore")?.[0]} errorId="donatedBefore-error">
          {DONATED_BEFORE.map((option) => (
            <label key={option} className={choiceCardClass}>
              <Radio
                name="donatedBefore"
                value={option}
                required
                defaultChecked={value("donatedBefore") === option}
                onChange={() => setDonatedBefore(option)}
              />
              {tEnum(`donatedBefore.${option}`)}
            </label>
          ))}
        </ChoiceFieldset>

        {/* Rendered without JS too; the server ignores it unless the answer is YES. */}
        <Field
          id="lastDonationMonth"
          label={t("lastDonationMonth")}
          optional
          errors={errors("lastDonationMonth")}
          className={donatedBefore && donatedBefore !== "YES" ? "hidden" : undefined}
        >
          {(aria) => (
            <MonthPicker
              key={value("lastDonationMonth")}
              {...aria}
              name="lastDonationMonth"
              max={today.slice(0, 7)}
              defaultValue={value("lastDonationMonth")}
            />
          )}
        </Field>
      </FormSection>

      <FormSection id="section-contact" title={t("sectionContact")}>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="city" label={t("city")} errors={errors("city")}>
            {(aria) => (
              <Input {...aria} name="city" autoComplete="address-level2" required maxLength={80} defaultValue={value("city")} />
            )}
          </Field>
          <Field id="areaId" label={t("area")} optional errors={errors("areaId")}>
            {(aria) => (
              <Select key={value("areaId")} {...aria} name="areaId" defaultValue={value("areaId")}>
                <option value="">{t("areaOther")}</option>
                {areas.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </div>

        <ChoiceFieldset
          legend={t("preferredContact")}
          error={errors("preferredContact")?.[0]}
          errorId="preferredContact-error"
          className="sm:grid-cols-2"
        >
          {CONTACT_METHODS.map((method) => (
            <label key={method} className={choiceCardClass}>
              <Radio name="preferredContact" value={method} required defaultChecked={value("preferredContact") === method} />
              {tEnum(`contactMethod.${method}`)}
            </label>
          ))}
        </ChoiceFieldset>
      </FormSection>
    </>
  );
}
