import { Suspense } from "react";
import { asc } from "drizzle-orm";
import { db } from "@/lib/db";
import { roomTypes, settings, users } from "@/db/schema";
import { requireRole } from "@/lib/auth";
import { getKpiGoals } from "@/lib/kpi";
import { DEFAULT_HOSTEL_INFO } from "@/lib/public-constants";
import {
  HostelConfigForm,
  KpiGoalsForm,
} from "@/components/panel/ajustes-forms";
import { UsersManagementPanel } from "@/components/panel/ajustes-users";
import { TwoFactorSettingsCard } from "@/components/panel/ajustes-totp";
import { ExtraSettingsForms } from "@/components/panel/ajustes-extra";
import { DEFAULT_NATIONAL_HOLIDAYS } from "@/lib/complaints";
import { getPaymentSettings } from "@/lib/billing";
import { DEFAULT_CAMPAIGN_VARIANTS, type CampaignVariant } from "@/lib/public-data";
import { DEFAULT_BAR_SCHEDULE, type BarSchedule } from "@/lib/store";

async function AjustesContent() {
  const session = await requireRole(["propietario"]);

  const [goals, settingRows, typeRows, userRows, paymentSettings] = await Promise.all([
    getKpiGoals(),
    db.select().from(settings),
    db.select().from(roomTypes),
    db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        active: users.active,
        totpEnabled: users.totpEnabled,
      })
      .from(users)
      .orderBy(asc(users.createdAt)),
    getPaymentSettings(),
  ]);

  const map = new Map(settingRows.map((s) => [s.key, s.value]));
  const rawInfo = (map.get("hostel_info") ?? {}) as Partial<{
    name: string;
    legalName: string;
    slogan: string;
    address: string;
    fiscalAddress: string;
    phone: string;
    email: string;
    ruc: string;
    lat: number | null;
    lng: number | null;
  }>;
  const rawPolicies = (map.get("policies") ?? {}) as Partial<{
    checkInTime: string;
    checkOutTime: string;
    freeCancellationHours: number;
  }>;

  const mat = typeRows.find((t) => t.code === "MAT");
  const dob = typeRows.find((t) => t.code === "DOB");

  const barSchedule: BarSchedule = {
    ...DEFAULT_BAR_SCHEDULE,
    ...((map.get("bar_schedule") ?? {}) as Partial<BarSchedule>),
  };
  const rawHolidays = map.get("national_holidays");
  const holidays = Array.isArray(rawHolidays)
    ? rawHolidays.filter((x): x is string => typeof x === "string")
    : [...DEFAULT_NATIONAL_HOLIDAYS];
  const campaignVariants: Record<string, CampaignVariant> = {
    ...DEFAULT_CAMPAIGN_VARIANTS,
    ...((map.get("campaign_variants") ?? {}) as Record<string, CampaignVariant>),
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-deep">
          Ajustes del Hostal (Solo propietario)
        </h1>
        <p className="text-sm text-text-secondary">
          Configura metas de KPI, datos del establecimiento, horarios, tarifas y
          consulta usuarios del panel.
        </p>
      </div>

      <KpiGoalsForm goals={goals} />

      <HostelConfigForm
        info={{
          name: rawInfo.name ?? DEFAULT_HOSTEL_INFO.name,
          legalName: rawInfo.legalName ?? "",
          slogan: rawInfo.slogan ?? DEFAULT_HOSTEL_INFO.slogan,
          address: rawInfo.address ?? DEFAULT_HOSTEL_INFO.address,
          fiscalAddress: rawInfo.fiscalAddress ?? "",
          phone: rawInfo.phone ?? DEFAULT_HOSTEL_INFO.phoneDisplay,
          email: rawInfo.email ?? "",
          ruc: rawInfo.ruc ?? "",
          lat:
            typeof rawInfo.lat === "number" && Number.isFinite(rawInfo.lat)
              ? String(rawInfo.lat)
              : "",
          lng:
            typeof rawInfo.lng === "number" && Number.isFinite(rawInfo.lng)
              ? String(rawInfo.lng)
              : "",
        }}
        policies={{
          checkInTime: rawPolicies.checkInTime ?? "",
          checkOutTime: rawPolicies.checkOutTime ?? "",
          freeCancellationHours:
            Number(
              rawPolicies.freeCancellationHours ??
                DEFAULT_HOSTEL_INFO.cancellationHours
            ),
          depositRuleType:
            (rawPolicies as { depositRule?: { type?: string } }).depositRule
              ?.type === "fixed" ||
            (rawPolicies as { depositRule?: { type?: string } }).depositRule
              ?.type === "percent"
              ? ((
                  rawPolicies as {
                    depositRule: { type: "fixed" | "percent" };
                  }
                ).depositRule.type)
              : "first_night",
          depositRuleValue: Number(
            (rawPolicies as { depositRule?: { value?: number } }).depositRule
              ?.value ?? 0
          ),
          loyaltyEnabled: Boolean(
            (rawPolicies as { loyaltyEnabled?: boolean }).loyaltyEnabled
          ),
        }}
        matPrice={Number(mat?.basePrice ?? 50)}
        dobPrice={Number(dob?.basePrice ?? 70)}
      />

      <UsersManagementPanel
        usersList={userRows}
        currentUserId={session.userId}
      />

      <TwoFactorSettingsCard
        initialEnabled={
          userRows.find((u) => u.id === session.userId)?.totpEnabled ?? false
        }
      />

      <ExtraSettingsForms
        barSchedule={barSchedule}
        holidays={holidays}
        campaignVariants={campaignVariants}
        paymentSettings={paymentSettings}
      />
    </div>
  );
}

export default function AjustesPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-border-subtle bg-white p-8 text-sm text-text-secondary">
          Cargando ajustes...
        </div>
      }
    >
      <AjustesContent />
    </Suspense>
  );
}
