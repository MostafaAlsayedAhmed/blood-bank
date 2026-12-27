import { getTranslations } from "next-intl/server";
import { getOptionalAuthContext } from "@/server/auth/dal";
import { roleHasPermission } from "@/domain/auth/permissions";
import { NAV_ITEMS } from "@/features/navigation/nav-items";
import { SidebarNav } from "@/features/navigation/components/sidebar-nav";
import { signOutAction } from "@/features/auth/actions";
import { Button } from "@/components/ui/button";
import { BrandMark } from "@/components/shared/brand-mark";
import { LanguageSwitcher } from "@/features/i18n/components/language-switcher";

/**
 * Dashboard shell. It reads the session only to render the nav and user menu;
 * it makes NO authorization decisions — every page calls requirePagePermission().
 */
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getOptionalAuthContext();
  const t = await getTranslations();
  const items = ctx ? NAV_ITEMS.filter((item) => roleHasPermission(ctx.role, item.permission)) : [];

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[16rem_1fr]">
      <aside className="flex flex-col border-b bg-card md:sticky md:top-0 md:h-dvh md:border-b-0 md:border-e">
        <div className="flex items-center gap-3 px-4 py-4 md:px-5 md:py-5">
          <BrandMark />
          <div className="min-w-0">
            <p className="truncate font-extrabold leading-tight tracking-tight">{t("app.name")}</p>
            <p className="truncate text-[11px] font-medium text-muted-foreground">
              {ctx?.hospitalName ?? t("app.tagline")}
            </p>
          </div>
        </div>
        <div className="px-2 pb-3 md:flex-1 md:overflow-y-auto md:px-3 md:pb-6">
          <SidebarNav items={items} />
        </div>
        {ctx ? (
          <div className="flex items-center gap-2.5 border-t px-4 py-3 md:flex-col md:items-stretch md:gap-3 md:px-5 md:py-4">
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              <span
                aria-hidden="true"
                className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-xs font-bold text-primary"
              >
                {ctx.name.trim().charAt(0).toUpperCase()}
              </span>
              <span className="flex min-w-0 flex-col leading-tight">
                <span className="truncate text-sm font-semibold">{ctx.name}</span>
                <span className="truncate text-[11px] text-muted-foreground">{t(`roles.${ctx.role}`)}</span>
              </span>
            </div>
            <form action={signOutAction}>
              <Button type="submit" variant="outline" size="sm" className="md:w-full">
                {t("nav.signOut")}
              </Button>
            </form>
          </div>
        ) : null}
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex flex-wrap items-center justify-end gap-3 border-b bg-card/85 px-4 py-2.5 backdrop-blur empty:hidden supports-[backdrop-filter]:bg-card/70 md:px-8">
          <LanguageSwitcher className="me-auto" />
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 md:px-8 md:py-8">{children}</main>
      </div>
    </div>
  );
}
