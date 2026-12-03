import { Suspense } from "react";
import { db } from "@/lib/db";
import { roomTypes, settings, users } from "@/db/schema";
import { requireRole } from "@/lib/auth";
import { getKpiGoals } from "@/lib/kpi";
import { HOSTEL_INFO } from "@/lib/public-data";
import {
  HostelConfigForm,
  KpiGoalsForm,
} from "@/components/panel/ajustes-forms";

async function AjustesContent() {
  await requireRole(["propietario"]);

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
      })
      .from(users),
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
        <h1 className="text-2xl font-bold text-[#6B1E2E]">
          Ajustes del Hostal (Solo propietario)
        </h1>
        <p className="text-sm text-[#5A4448]">
          Configura metas de KPI, datos del establecimiento, horarios, tarifas y
          consulta usuarios del panel.
        </p>
      </div>

      <KpiGoalsForm goals={goals} />

      <HostelConfigForm
        info={{
          name: rawInfo.name ?? HOSTEL_INFO.name,
          slogan: rawInfo.slogan ?? HOSTEL_INFO.slogan,
          address: rawInfo.address ?? HOSTEL_INFO.address,
          phone: rawInfo.phone ?? HOSTEL_INFO.phoneDisplay,
        }}
        policies={{
          checkInTime: rawPolicies.checkInTime ?? HOSTEL_INFO.checkInTime,
          checkOutTime: rawPolicies.checkOutTime ?? HOSTEL_INFO.checkOutTime,
          freeCancellationHours:
            Number(rawPolicies.freeCancellationHours ?? HOSTEL_INFO.cancellationHours),
        }}
        matPrice={Number(mat?.basePrice ?? 50)}
        dobPrice={Number(dob?.basePrice ?? 70)}
      />

      <section className="rounded-xl border border-[#E6D9C7] bg-white p-5 shadow-xs">
        <h2 className="text-base font-bold text-[#6B1E2E]">
          Usuarios del sistema ({userRows.length})
        </h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E6D9C7] text-xs uppercase text-[#5A4448]">
                <th className="py-2 pr-4">Nombre</th>
                <th className="py-2 pr-4">Correo</th>
                <th className="py-2 pr-4">Rol</th>
                <th className="py-2">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1E8DA]">
              {userRows.map((u) => (
                <tr key={u.id}>
                  <td className="py-2.5 pr-4 font-medium">{u.name}</td>
                  <td className="py-2.5 pr-4 text-xs">{u.email}</td>
                  <td className="py-2.5 pr-4 text-xs uppercase font-semibold text-[#6B1E2E]">
                    {u.role}
                  </td>
                  <td className="py-2.5 text-xs">
                    {u.active ? "Activo" : "Inactivo"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default function AjustesPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-[#E6D9C7] bg-white p-8 text-sm text-[#5A4448]">
          Cargando ajustes...
        </div>
      }
    >
      <AjustesContent />
    </Suspense>
  );
}
