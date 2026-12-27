import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { LanguageSwitcher } from "@/features/i18n/components/language-switcher";
import { BrandMark } from "@/components/shared/brand-mark";

/** Public pages (/register, /privacy): no session, no dashboard chrome, no analytics. */
export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const t = await getTranslations();
  return (
    <div className="flex min-h-dvh flex-col bg-[radial-gradient(ellipse_at_top,var(--primary-subtle),transparent_55%)]">
      <header className="sticky top-0 z-40 border-b bg-card/85 backdrop-blur supports-[backdrop-filter]:bg-card/70">
        <div className="mx-auto flex h-16 max-w-2xl items-center justify-between gap-3 px-4">
          <Link href="/register" className="flex items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <BrandMark />
            <span className="font-extrabold tracking-tight text-foreground">{t("app.name")}</span>
          </Link>
          <LanguageSwitcher />
        </div>
      </header>
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8 sm:py-10">{children}</main>
      <footer className="border-t bg-card/60">
        <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-muted-foreground">
          <span>{t("app.name")}</span>
          <Link href="/privacy" className="font-medium hover:text-foreground hover:underline">
            {t("privacyNotice.title")}
          </Link>
        </div>
      </footer>
    </div>
  );
}
