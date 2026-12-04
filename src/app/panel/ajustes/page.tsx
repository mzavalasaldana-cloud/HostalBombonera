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

async function AjustesContent() {
  const session = await requireRole(["propietario"]);

  const [goals, settingRows, typeRows, userRows] = await Promise.all([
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
  ]);

  const map = new Map(settingRows.map((s) => [s.key, s.value]));
  const rawInfo = (map.get("hostel_info") ?? {}) as Partial<{
    name: string;
    slogan: string;
    address: string;
    phone: string;
  }>;
  const rawPolicies = (map.get("policies") ?? {}) as Partial<{
    checkInTime: string;
    checkOutTime: string;
    freeCancellationHours: number;
  }>;

  const mat = typeRows.find((t) => t.code === "MAT");
  const dob = typeRows.find((t) => t.code === "DOB");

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
          slogan: rawInfo.slogan ?? DEFAULT_HOSTEL_INFO.slogan,
          address: rawInfo.address ?? DEFAULT_HOSTEL_INFO.address,
          phone: rawInfo.phone ?? DEFAULT_HOSTEL_INFO.phoneDisplay,
        }}
        policies={{
          checkInTime: rawPolicies.checkInTime ?? DEFAULT_HOSTEL_INFO.checkInTime,
          checkOutTime: rawPolicies.checkOutTime ?? DEFAULT_HOSTEL_INFO.checkOutTime,
          freeCancellationHours:
            Number(
              rawPolicies.freeCancellationHours ??
                DEFAULT_HOSTEL_INFO.cancellationHours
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
