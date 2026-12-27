import { getTranslations } from "next-intl/server";

/** Shown on /privacy until the notice and consent wording are approved (L3/L4). */
export async function DraftBanner() {
  const t = await getTranslations("privacyNotice");
  return (
    <p role="note" className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-sm font-medium text-amber-900">
      {t("draftBanner")}
    </p>
  );
}
