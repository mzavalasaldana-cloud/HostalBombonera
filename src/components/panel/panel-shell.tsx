"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Sun,
  CalendarDays,
  BookOpenCheck,
  BedDouble,
  Users,
  Wallet,
  MessageCircle,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  Hotel,
  Info,
} from "lucide-react";
import type { SessionPayload } from "@/lib/auth-token";
import type { UserRole } from "@/db/schema";
import { logoutAction } from "@/app/login/actions";

interface NavItem {
  label: string;
  href: string;
  iconName:
    | "hoy"
    | "calendario"
    | "reservas"
    | "habitaciones"
    | "huespedes"
    | "caja"
    | "whatsapp"
    | "kpi"
    | "ajustes";
  roles: readonly UserRole[];
}

const NAV_ITEMS: readonly NavItem[] = [
  { label: "Hoy", href: "/panel", iconName: "hoy", roles: ["propietario", "recepcion"] },
  {
    label: "Calendario",
    href: "/panel/calendario",
    iconName: "calendario",
    roles: ["propietario", "recepcion"],
  },
  {
    label: "Reservas",
    href: "/panel/reservas",
    iconName: "reservas",
    roles: ["propietario", "recepcion"],
  },
  {
    label: "Habitaciones",
    href: "/panel/habitaciones",
    iconName: "habitaciones",
    roles: ["propietario", "recepcion"],
  },
  {
    label: "Huéspedes",
    href: "/panel/huespedes",
    iconName: "huespedes",
    roles: ["propietario", "recepcion"],
  },
  {
    label: "Caja",
    href: "/panel/caja",
    iconName: "caja",
    roles: ["propietario", "recepcion"],
  },
  {
    label: "WhatsApp",
    href: "/panel/whatsapp",
    iconName: "whatsapp",
    roles: ["propietario", "recepcion"],
  },
  {
    label: "KPI",
    href: "/panel/kpi",
    iconName: "kpi",
    roles: ["propietario"],
  },
  {
    label: "Ajustes",
    href: "/panel/ajustes",
    iconName: "ajustes",
    roles: ["propietario"],
  },
];

function NavIcon({
  name,
  active,
}: {
  name: NavItem["iconName"];
  active: boolean;
}) {
  const cls = active
    ? "h-4 w-4 shrink-0 text-[#C9A227]"
    : name === "whatsapp"
      ? "h-4 w-4 shrink-0 text-[#72D69E]"
      : "h-4 w-4 shrink-0 text-[#FBF6EE]/80";

  switch (name) {
    case "hoy":
      return <Sun className={cls} />;
    case "calendario":
      return <CalendarDays className={cls} />;
    case "reservas":
      return <BookOpenCheck className={cls} />;
    case "habitaciones":
      return <BedDouble className={cls} />;
    case "huespedes":
      return <Users className={cls} />;
    case "caja":
      return <Wallet className={cls} />;
    case "whatsapp":
      return <MessageCircle className={cls} />;
    case "kpi":
      return <BarChart3 className={cls} />;
    case "ajustes":
      return <Settings className={cls} />;
  }
}

export function PanelShell({
  session,
  children,
}: {
  session: SessionPayload;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const visibleNav = NAV_ITEMS.filter((item) =>
    item.roles.includes(session.role)
  );

  const roleLabel =
    session.role === "propietario" ? "Propietario" : "Recepción";

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#6B1E2E] text-[#FBF6EE]">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-4">
        <Link href="/panel" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#C9A227] text-[#2A1B1E]">
            <Hotel className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold leading-tight text-white">
              La Bombonera
            </p>
            <p className="text-[11px] text-[#FBF6EE]/75">Chepén · Panel</p>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Cerrar menú"
          className="rounded-lg p-2 text-white/80 hover:bg-white/10 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav
        aria-label="Navegación principal del panel"
        className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
      >
        {visibleNav.map((item) => {
          const isActive =
            item.href === "/panel"
              ? pathname === "/panel"
              : pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex min-h-[44px] items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                isActive
                  ? "bg-white/15 text-white ring-1 ring-[#C9A227]/60"
                  : "text-[#FBF6EE]/85 hover:bg-white/10 hover:text-white"
              }`}
            >
              <NavIcon name={item.iconName} active={isActive} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-4">
        <div className="mb-3 rounded-lg bg-black/20 px-3 py-2.5">
          <p className="truncate text-xs font-semibold text-white">
            {session.name}
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-[#C9A227]">
            {roleLabel}
          </p>
        </div>

        <form action={logoutAction}>
          <button
            type="submit"
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-white/20 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/10"
          >
            <LogOut className="h-4 w-4" />
            Cerrar sesión
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#FBF6EE] text-[#2A1B1E]">
      {/* Barra lateral escritorio */}
      <aside className="hidden w-64 shrink-0 print:hidden lg:block">{sidebarContent}</aside>

      {/* Cajón móvil */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[80vw]">
            {sidebarContent}
          </aside>
        </div>
      ) : null}

      {/* Columna principal */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Franja obligatoria de demostración (SPEC §10) */}
        <div className="flex items-center justify-between gap-2 border-b border-[#C9A227]/40 bg-[#C9A227]/20 px-4 py-2 text-xs font-medium text-[#5A3E00] print:hidden">
          <div className="flex items-center gap-2">
            <Info className="h-4 w-4 shrink-0 text-[#6B1E2E]" />
            <span>
              <strong>Datos de demostración</strong> — Proyecto académico
              Hostal La Bombonera (Chepén).
            </span>
          </div>
          <span className="hidden rounded-full bg-[#6B1E2E] px-2.5 py-0.5 text-[11px] font-semibold text-white sm:inline-block">
            {roleLabel}
          </span>
        </div>

        {/* Cabecera móvil */}
        <header className="flex items-center justify-between border-b border-[#E6D9C7] bg-white px-4 py-3 print:hidden lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Abrir menú"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#E6D9C7] text-[#6B1E2E]"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="text-sm font-bold text-[#6B1E2E]">
            Hostal La Bombonera
          </span>
          <span className="text-xs font-medium text-[#5A4448]">
            {roleLabel}
          </span>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
