import { getTranslations } from "next-intl/server";
import { requirePagePermission } from "@/server/auth/dal";
import { listActiveAreas } from "@/server/queries/donors";
import { DonorForm } from "@/features/donors/components/donor-form";
import { PageHeader } from "@/components/shared/page-header";
import { hospitalToday } from "@/lib/today";

export default async function NewDonorPage() {
  const ctx = await requirePagePermission("donor:create");
  const t = await getTranslations("donors");
  const areas = await listActiveAreas(ctx.hospitalId);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t("newTitle")} description={t("newIntro")} />
      <DonorForm mode="create" areas={areas} today={hospitalToday()} />
    </div>
  );
}
