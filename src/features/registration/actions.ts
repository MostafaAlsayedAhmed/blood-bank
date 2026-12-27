"use server";

import { redirect } from "next/navigation";
import { runPublicAction } from "@/server/actions/run-action";
import { registerPublicDonor, type RegistrationOutcome } from "@/server/services/registration";
import { verifyTurnstile } from "@/server/services/turnstile";
import { HONEYPOT_FIELD, registrationSchema, TURNSTILE_FIELD } from "@/domain/donor/schemas";
import { formDataToObject } from "@/lib/form-data";
import { hospitalToday } from "@/lib/today";
import type { ActionResult } from "@/lib/action-result";

export type RegistrationState =
  | (ActionResult<RegistrationOutcome | "captchaFailed"> & { values?: Record<string, string> })
  | null;

/**
 * Public registration (W1). Unauthenticated by design: the form is the only public
 * write. The response never says whether the phone number was already registered.
 */
export async function registerAction(_prev: RegistrationState, formData: FormData): Promise<RegistrationState> {
  const { [TURNSTILE_FIELD]: turnstileToken, ...raw } = formDataToObject(formData);

  // Honeypot filled: behave exactly like success, store nothing.
  if (raw[HONEYPOT_FIELD]) redirect("/register/thanks");

  const result = await runPublicAction(
    {
      schema: registrationSchema(hospitalToday()),
      // Bot check runs only once the form is valid, and before the throttle so bots
      // cannot use up the per-IP budget of people sharing a connection.
      handler: async (pctx, input) =>
        (await verifyTurnstile(turnstileToken)) === "passed" ? registerPublicDonor(pctx, input) : "captchaFailed",
    },
    raw,
  );

  if (result.ok && result.data === "accepted") redirect("/register/thanks");
  // Echo back only what the user typed, so the form can be corrected without retyping.
  return { ...result, values: raw };
}
