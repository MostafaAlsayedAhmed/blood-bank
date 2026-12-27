import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import * as z from "zod";
import { requirePagePermission } from "@/server/auth/dal";
import { getDonorProfile, type DonorProfile } from "@/server/queries/donors";
import { roleHasPermission } from "@/domain/auth/permissions";
import { ageOn } from "@/domain/dates";
import { isDomainError } from "@/domain/errors";
import { bloodGroupLabel } from "@/domain/blood-group";
import { CONSENT_PURPOSES } from "@/domain/donor/enums";
import { allowedEligibilityTargets } from "@/domain/donor/transitions";
import { BloodGroupBadge, DonorStatusBadges, StatusBadge } from "@/features/donors/components/status-badges";
import { RevealPhone } from "@/features/donors/components/reveal-phone";
import {
  ActivityForm,
  AvailabilityForm,
  ConsentAction,
  EligibilityForm,
  NoteForm,
  VerificationActions,
} from "@/features/donors/components/donor-panels";
import { DateText } from "@/components/shared/date-text";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Tabs, type TabItem } from "@/components/ui/tabs";
import { hospitalToday } from "@/lib/today";

/** Donor profile (spec §10). Viewing it is recorded as donor.viewed in the audit log. */
export default async function DonorProfilePage({ params }: { params: Promise<{ donorId: string }> }) {
  const ctx = await requirePagePermission("donor:read");
  const { donorId } = await params;
  if (!z.uuid().safeParse(donorId).success) notFound();

  const today = hospitalToday();
  const donor = await getDonorProfile(ctx, donorId, today).catch((error: unknown) => {
    if (isDomainError(error) && error.code === "NOT_FOUND") notFound();
    throw error;
  });

  const t = await getTranslations("donors");
  const tEnum = await getTranslations("enums");
  const can = (p: Parameters<typeof roleHasPermission>[1]) => roleHasPermission(ctx.role, p);
  const activeConsents = new Set(donor.consents.filter((c) => !c.withdrawnAt).map((c) => c.purpose));
  const missingConsent = CONSENT_PURPOSES.some((p) => !activeConsents.has(p));
  const awaitingReview = donor.verificationStatus === "PENDING" || donor.needsReview;

  const tabs: TabItem[] = [
    {
      id: "details",
      label: t("profile.details"),
      content: (
        <Panel>
          <Details donor={donor} />
        </Panel>
      ),
    },
    {
      id: "verification",
      label: t("verification.title"),
      indicator: awaitingReview ? <AttentionDot /> : undefined,
      content: (
        <Panel
          status={<StatusBadge axis="verification" value={donor.verificationStatus} />}
          actions={
            <VerificationActions
              donorId={donor.id}
              status={donor.verificationStatus}
              needsReview={donor.needsReview}
              canVerify={can("donor:verify")}
              canAdmin={can("donor:verify_admin")}
            />
          }
          note={t("profile.bloodGroupVerificationBlocked")}
        >
          <History title={t("verification.history")} empty={t("verification.historyEmpty")}>
            {donor.verifications.map((v) => (
              <HistoryItem key={v.id} at={v.createdAt} by={v.decidedBy} note={v.note}>
                {tEnum(`verificationDecision.${v.decision}`)}
                {v.rejectionReason ? ` · ${tEnum(`rejectionReason.${v.rejectionReason}`)}` : ""}
              </HistoryItem>
            ))}
          </History>
        </Panel>
      ),
    },
    {
      id: "eligibility",
      label: t("eligibility.title"),
      content: (
        <Panel
          status={
            <>
              <StatusBadge axis="eligibility" value={donor.eligibilityStatus} />
              {donor.ineligibleUntil ? <Meta>{t("profile.ineligibleUntil", { date: donor.ineligibleUntil })}</Meta> : null}
              {donor.nextEligibleOn ? <Meta>{t("profile.nextEligibleOn", { date: donor.nextEligibleOn })}</Meta> : null}
            </>
          }
          actions={
            <EligibilityForm
              donorId={donor.id}
              current={donor.eligibilityStatus}
              targets={allowedEligibilityTargets(donor.eligibilityStatus)}
              canRecord={can("donor:set_eligibility")}
              canCorrect={can("donor:eligibility_correct")}
            />
          }
        >
          <History title={t("eligibility.history")} empty={t("eligibility.historyEmpty")}>
            {donor.eligibilityHistory.map((e) => (
              <HistoryItem key={e.id} at={e.createdAt} by={e.recordedBy} note={e.note}>
                {tEnum(`eligibilityStatus.${e.status}`)}
                {e.until ? ` · ${t("profile.ineligibleUntil", { date: e.until })}` : ""}
              </HistoryItem>
            ))}
          </History>
        </Panel>
      ),
    },
    {
      id: "availability",
      label: t("profile.availabilityActivity"),
      content: (
        <div className="flex flex-col gap-4">
          <Panel
            title={t("availability.title")}
            status={
              <>
                <StatusBadge axis="availability" value={donor.availability} />
                {donor.unavailableUntil ? <Meta>{t("profile.unavailableUntil", { date: donor.unavailableUntil })}</Meta> : null}
              </>
            }
            actions={can("donor:update") ? <AvailabilityForm donorId={donor.id} current={donor.availability} /> : null}
          />
          <Panel
            title={t("activity.title")}
            status={
              <>
                <StatusBadge axis="activity" value={donor.activityStatus} />
                {donor.inactiveReason ? <Meta>{tEnum(`inactiveReason.${donor.inactiveReason}`)}</Meta> : null}
              </>
            }
            actions={
              can("donor:update") ? (
                <ActivityForm
                  donorId={donor.id}
                  status={donor.activityStatus}
                  canReactivate={activeConsents.has("REGISTRY") && activeConsents.has("CONTACT")}
                />
              ) : null
            }
          />
        </div>
      ),
    },
    {
      id: "consent",
      label: t("consent.title"),
      indicator: missingConsent ? <AttentionDot /> : undefined,
      content: (
        <div className="flex flex-col gap-4">
          {CONSENT_PURPOSES.map((purpose) => {
            const records = donor.consents.filter((c) => c.purpose === purpose);
            const active = activeConsents.has(purpose);
            const purposeLabel = tEnum(`consentPurpose.${purpose}`);
            return (
              <Panel
                key={purpose}
                data-testid={`consent-${purpose}`}
                title={purposeLabel}
                status={<Badge tone={active ? "positive" : "negative"}>{active ? t("consent.active") : t("consent.missing")}</Badge>}
                actions={
                  <ConsentAction
                    donorId={donor.id}
                    purpose={purpose}
                    purposeLabel={purposeLabel}
                    active={active}
                    canWithdraw={can("consent:withdraw")}
                    canGrant={can("donor:update")}
                  />
                }
              >
                {records.length ? (
                  <ul className="flex flex-col gap-1.5 text-xs text-muted-foreground">
                    {records.map((c) => (
                      <li key={c.id}>
                        {t("consent.granted")} <DateText value={c.grantedAt} withTime /> · {tEnum(`consentChannel.${c.channel}`)} ·{" "}
                        {t("consent.notice", { version: c.noticeVersion })}
                        {c.withdrawnAt ? (
                          <>
                            {" "}
                            · {t("consent.withdrawn")} <DateText value={c.withdrawnAt} withTime />
                          </>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-muted-foreground">{t("consent.none")}</p>
                )}
              </Panel>
            );
          })}
        </div>
      ),
    },
  ];

  if (donor.notes) {
    tabs.push({
      id: "notes",
      label: t("notes.title"),
      indicator: donor.notes.length ? <Count value={donor.notes.length} /> : undefined,
      content: (
        <Panel>
          <NoteForm donorId={donor.id} />
          <History title={t("notes.title")} empty={t("notes.empty")} hideTitle>
            {donor.notes.map((n) => (
              <HistoryItem key={n.id} at={n.createdAt} by={n.author}>
                <span className="whitespace-pre-wrap font-normal">{n.body}</span>
              </HistoryItem>
            ))}
          </History>
        </Panel>
      ),
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <Link href="/donors" className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
            {/* Points back toward the start edge in both directions. */}
            <span aria-hidden="true" className="inline-block rtl:rotate-180">←</span> {t("title")}
          </Link>
          <h1 className="text-2xl font-extrabold tracking-tight">{donor.fullName}</h1>
          <DonorStatusBadges {...donor} />
        </div>
        {can("donor:update") ? (
          <Link href={`/donors/${donor.id}/edit`} className={buttonVariants({ variant: "outline" })}>
            {t("editTitle")}
          </Link>
        ) : null}
      </div>

      {awaitingReview && can("donor:verify") ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-950">
          <div className="flex flex-col gap-0.5">
            <p className="text-sm font-semibold">
              {donor.verificationStatus === "PENDING" ? t("profile.pendingTitle") : t("needsReview")}
            </p>
            <p className="text-sm text-amber-900/80">
              {donor.verificationStatus === "PENDING" ? t("verification.verifyHelp") : t("verification.clearReviewHelp")}
            </p>
          </div>
          <VerificationActions
            donorId={donor.id}
            status={donor.verificationStatus}
            needsReview={donor.needsReview}
            canVerify
            canAdmin={false}
          />
        </div>
      ) : null}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Tabs items={tabs} label={t("profile.sections")} className="order-2 lg:order-1" />

        <Card className="order-1 lg:sticky lg:top-6 lg:order-2">
          <CardHeader className="pb-4">
            <CardTitle>{t("profile.contact")}</CardTitle>
          </CardHeader>
          <CardContent>
            <KeyFacts donor={donor} today={today} canReveal={can("donor:read_contact")} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

/** Always-visible facts a coordinator needs while on the phone with the donor. */
async function KeyFacts({ donor, today, canReveal }: { donor: DonorProfile; today: string; canReveal: boolean }) {
  const t = await getTranslations("donors");
  const tEnum = await getTranslations("enums");
  return (
    <FactList
      rows={[
        [t("profile.phone"), <RevealPhone key="p" donorId={donor.id} masked={donor.maskedPhone} canReveal={canReveal} />],
        [t("profile.preferredContact"), tEnum(`contactMethod.${donor.preferredContact}`)],
        [t("columns.bloodGroup"), <BloodGroupBadge key="b" value={donor.bloodGroup} />],
        [t("profile.ageLabel"), t("profile.age", { age: ageOn(donor.dateOfBirth, today) })],
        [t("profile.location"), [donor.city, donor.areaName ?? t("areaNotListed")].join(" · ")],
      ]}
      stacked
    />
  );
}

async function Details({ donor }: { donor: DonorProfile }) {
  const t = await getTranslations("donors");
  const tEnum = await getTranslations("enums");
  return (
    <FactList
      rows={[
        [t("profile.dateOfBirth"), <DateText key="d" value={donor.dateOfBirth} />],
        [
          t("profile.bloodGroupSelf"),
          donor.selfReportedBloodGroup ? bloodGroupLabel(donor.selfReportedBloodGroup) : tEnum("bloodGroupUnknown"),
        ],
        [t("profile.city"), donor.city],
        [t("profile.area"), donor.areaName ?? t("areaNotListed")],
        [t("profile.donatedBefore"), tEnum(`donatedBefore.${donor.donatedBefore}`)],
        [t("profile.lastDonationMonth"), donor.selfReportedLastDonationMonth ?? "—"],
        [t("profile.source"), tEnum(`source.${donor.source}`)],
        [t("profile.registered"), <DateText key="r" value={donor.createdAt} withTime />],
      ]}
    />
  );
}

function FactList({ rows, stacked }: { rows: Array<[string, React.ReactNode]>; stacked?: boolean }) {
  return (
    <dl className="flex flex-col divide-y text-sm">
      {rows.map(([label, value]) => (
        <div
          key={label}
          className={
            stacked
              ? "flex flex-col gap-1 py-3 first:pt-0 last:pb-0"
              : "grid grid-cols-[minmax(8rem,40%)_1fr] items-center gap-x-4 py-2.5 first:pt-0 last:pb-0"
          }
        >
          <dt className="text-xs text-muted-foreground">{label}</dt>
          <dd className="font-medium">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** One section of a tab: a title, the current state with its actions on one row, then details. */
function Panel({
  title,
  status,
  actions,
  note,
  children,
  ...props
}: {
  title?: string;
  status?: React.ReactNode;
  actions?: React.ReactNode;
  note?: string;
  children?: React.ReactNode;
  "data-testid"?: string;
}) {
  const hasHead = Boolean(title || status || actions);
  return (
    <section className="flex flex-col gap-4 rounded-2xl border bg-card p-5 shadow-sm" {...props}>
      {hasHead ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-2">
            {title ? <h3 className="text-sm font-semibold">{title}</h3> : null}
            {status ? <div className="flex flex-wrap items-center gap-2">{status}</div> : null}
          </div>
          {actions}
        </div>
      ) : null}
      {note ? <p className="text-xs text-muted-foreground">{note}</p> : null}
      {children}
    </section>
  );
}

function Meta({ children }: { children: React.ReactNode }) {
  return <span className="text-sm text-muted-foreground">{children}</span>;
}

function AttentionDot() {
  return <span aria-hidden="true" className="size-1.5 rounded-full bg-amber-500" />;
}

function Count({ value }: { value: number }) {
  return <span className="rounded-full bg-muted px-1.5 text-[11px] font-semibold text-muted-foreground">{value}</span>;
}

function History({
  title,
  empty,
  hideTitle,
  children,
}: {
  title: string;
  empty: string;
  hideTitle?: boolean;
  children: React.ReactNode[];
}) {
  return (
    <section className="flex flex-col gap-3 border-t pt-4">
      <h3 className={hideTitle ? "sr-only" : "text-sm font-semibold"}>{title}</h3>
      {children.length === 0 ? (
        <p className="text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ol className="flex flex-col text-sm">{children}</ol>
      )}
    </section>
  );
}

/** Timeline entry: a dot on a vertical rule, newest first as delivered by the query. */
function HistoryItem({ at, by, note, children }: { at: string; by: string; note?: string | null; children: React.ReactNode }) {
  return (
    <li className="relative flex flex-col gap-0.5 border-s ps-4 pb-4 last:pb-0">
      <span aria-hidden="true" className="absolute -start-[4.5px] top-1.5 size-2 rounded-full bg-border" />
      <span className="font-medium">{children}</span>
      {note ? <span className="text-muted-foreground">{note}</span> : null}
      <span className="text-xs text-muted-foreground">
        <DateText value={at} withTime /> · {by}
      </span>
    </li>
  );
}
