import { getTranslations } from "next-intl/server";
import { requirePagePermission } from "@/server/auth/dal";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";

export default async function DashboardPage() {
  const ctx = await requirePagePermission("dashboard:read");
  const t = await getTranslations();

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t("dashboard.title")}
        description={t("dashboard.welcome", { name: ctx.name, role: t(`roles.${ctx.role}`) })}
      />
      {/* KPIs are built in Phase 7 from live queries; no placeholder numbers (brief §26 Phase 9). */}
      <EmptyState title={t("dashboard.emptyTitle")} description={t("dashboard.emptyBody")} />
    </div>
  );
}
