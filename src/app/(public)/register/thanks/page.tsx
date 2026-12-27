import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { buttonVariants } from "@/components/ui/button";

/** Generic confirmation: echoes nothing and is identical for new and existing registrations. */
export default async function RegisterThanksPage() {
  const t = await getTranslations("register");
  return (
    <div className="flex flex-col items-center gap-5 rounded-2xl border bg-card px-6 py-12 text-center shadow-xs">
      <span className="flex size-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/50">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="size-8">
          <path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-extrabold tracking-tight">{t("thanksTitle")}</h1>
        <p className="max-w-md leading-relaxed text-muted-foreground">{t("thanksBody")}</p>
      </div>
      <Link href="/register" className={buttonVariants({ variant: "outline" })}>
        {t("thanksAgain")}
      </Link>
    </div>
  );
}
