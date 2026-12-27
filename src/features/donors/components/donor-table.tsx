import Link from "next/link";
import { useTranslations } from "next-intl";
import { DateText } from "@/components/shared/date-text";
import { BloodGroupBadge, DonorStatusBadges } from "@/features/donors/components/status-badges";
import type { DonorRow } from "@/server/queries/donors";

/** Donor table with masked phones (spec §10). Used by the list, search results and review queue. */
export function DonorTable({ rows, caption }: { rows: readonly DonorRow[]; caption: string }) {
  const t = useTranslations("donors");
  return (
    <div className="overflow-x-auto rounded-2xl border bg-card shadow-xs">
      <table className="w-full min-w-[44rem] text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="border-b bg-muted/60 text-start text-xs text-muted-foreground">
          <tr>
            <th scope="col" className="px-4 py-3 text-start font-semibold">{t("columns.name")}</th>
            <th scope="col" className="px-4 py-3 text-start font-semibold">{t("columns.phone")}</th>
            <th scope="col" className="px-4 py-3 text-start font-semibold">{t("columns.bloodGroup")}</th>
            <th scope="col" className="px-4 py-3 text-start font-semibold">{t("columns.status")}</th>
            <th scope="col" className="px-4 py-3 text-start font-semibold">{t("columns.area")}</th>
            <th scope="col" className="px-4 py-3 text-start font-semibold">{t("columns.registered")}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-b transition-colors last:border-b-0 hover:bg-muted/40">
              <td className="px-4 py-3">
                <Link href={`/donors/${row.id}`} className="font-semibold text-foreground underline-offset-4 hover:text-primary hover:underline">
                  {row.fullName}
                </Link>
              </td>
              <td className="px-4 py-3 text-start font-mono text-xs">
                <span dir="ltr" className="inline-block">
                  {row.maskedPhone}
                </span>
              </td>
              <td className="px-4 py-3">
                <BloodGroupBadge value={row.bloodGroup} />
              </td>
              <td className="px-4 py-3">
                <DonorStatusBadges {...row} />
              </td>
              <td className="px-4 py-3">{row.areaName ?? t("areaNotListed")}</td>
              <td className="px-4 py-3 whitespace-nowrap">
                <DateText value={row.createdAt} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
