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
  FileText,
  MessageSquareQuote,
  ShoppingBag,
  ClipboardList,
  BookText,
  Megaphone,
  BadgeCheck,
  Gift,
  Globe,
  Link2,
  Package,
  Send,
  ShieldAlert,
  Tag,
  UserX,
  LogOut,
  Menu,
  X,
  Hotel,
  Info,
} from "lucide-react";
import type { SessionPayload } from "@/lib/auth-token";
import type { UserRole } from "@/db/schema";
import { logoutAction } from "@/app/login/actions";
import { ThemeToggle } from "@/components/theme-toggle";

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
    | "pagos"
    | "whatsapp"
    | "productos"
    | "pedidos"
    | "reclamaciones"
    | "promociones"
    | "blog"
    | "resenas"
    | "reputacion"
    | "landings"
    | "codigos"
    | "utm"
    | "paquetes"
    | "vales"
    | "abandonadas"
    | "mensajes"
    | "kpi"
    | "ajustes";
  roles: readonly UserRole[];
}

const NAV_ITEMS: readonly NavItem[] = [
  { label: "Hoy", href: "/panel", iconName: "hoy", roles: ["propietario", "recepcion", "marketing"] },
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
    label: "Pagos por verificar",
    href: "/panel/pagos-por-verificar",
    iconName: "pagos",
    roles: ["propietario", "recepcion"],
  },
  {
    label: "Pedidos",
    href: "/panel/pedidos",
    iconName: "pedidos",
    roles: ["propietario", "recepcion"],
  },
  {
    label: "Productos",
    href: "/panel/productos",
    iconName: "productos",
    roles: ["propietario", "recepcion", "marketing"],
  },
  {
    label: "Mensajes del día",
    href: "/panel/mensajes-del-dia",
    iconName: "mensajes",
    roles: ["propietario", "recepcion"],
  },
  {
    label: "WhatsApp",
    href: "/panel/whatsapp",
    iconName: "whatsapp",
    roles: ["propietario", "recepcion"],
  },
  {
    label: "Reclamaciones",
    href: "/panel/reclamaciones",
    iconName: "reclamaciones",
    roles: ["propietario", "recepcion"],
  },
  {
    label: "Reseñas",
    href: "/panel/resenas",
    iconName: "resenas",
    roles: ["propietario", "recepcion", "marketing"],
  },
  {
    label: "Reputación",
    href: "/panel/reputacion",
    iconName: "reputacion",
    roles: ["propietario", "recepcion", "marketing"],
  },
  {
    label: "Promociones",
    href: "/panel/promociones",
    iconName: "promociones",
    roles: ["propietario", "marketing"],
  },
  {
    label: "Blog",
    href: "/panel/blog",
    iconName: "blog",
    roles: ["propietario", "marketing"],
  },
  {
    label: "Landings SEO",
    href: "/panel/landings",
    iconName: "landings",
    roles: ["propietario", "marketing"],
  },
  {
    label: "Códigos promo",
    href: "/panel/codigos",
    iconName: "codigos",
    roles: ["propietario", "marketing"],
  },
  {
    label: "Enlaces UTM",
    href: "/panel/utm",
    iconName: "utm",
    roles: ["propietario", "marketing"],
  },
  {
    label: "Paquetes",
    href: "/panel/paquetes",
    iconName: "paquetes",
    roles: ["propietario", "marketing"],
  },
  {
    label: "Vales regalo",
    href: "/panel/vales",
    iconName: "vales",
    roles: ["propietario", "recepcion", "marketing"],
  },
  {
    label: "Abandonadas",
    href: "/panel/abandonadas",
    iconName: "abandonadas",
    roles: ["propietario", "marketing"],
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
    ? "h-4 w-4 shrink-0 text-white"
    : name === "whatsapp"
      ? "h-4 w-4 shrink-0 text-[#72D69E]"
      : "h-4 w-4 shrink-0 text-surface/80";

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
    case "pagos":
      return <BadgeCheck className={cls} />;
    case "whatsapp":
      return <MessageCircle className={cls} />;
    case "productos":
      return <ShoppingBag className={cls} />;
    case "pedidos":
      return <ClipboardList className={cls} />;
    case "reclamaciones":
      return <BookText className={cls} />;
    case "promociones":
      return <Megaphone className={cls} />;
    case "blog":
      return <FileText className={cls} />;
    case "resenas":
      return <MessageSquareQuote className={cls} />;
    case "reputacion":
      return <ShieldAlert className={cls} />;
    case "landings":
      return <Globe className={cls} />;
    case "codigos":
      return <Tag className={cls} />;
    case "utm":
      return <Link2 className={cls} />;
    case "paquetes":
      return <Package className={cls} />;
    case "vales":
      return <Gift className={cls} />;
    case "abandonadas":
      return <UserX className={cls} />;
    case "mensajes":
      return <Send className={cls} />;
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
    session.role === "propietario"
      ? "Propietario"
      : session.role === "marketing"
        ? "Marketing"
        : "Recepción";

  const sidebarContent = (
    <div className="flex h-full flex-col bg-brand-deep text-surface">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-4">
        <Link href="/panel" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-light text-brand-deep">
            <Hotel className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold leading-tight text-white">
              La Bombonera
            </p>
            <p className="text-[11px] text-surface/80">Chepén · Panel</p>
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
                  ? "bg-brand-action text-white ring-1 ring-brand-light/70"
                  : "text-surface/85 hover:bg-white/10 hover:text-white"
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
          <p className="mt-0.5 text-[11px] font-medium text-brand-light">
            {roleLabel}
          </p>
        </div>

        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-surface/80">Tema</span>
          <ThemeToggle compact />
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
    <div className="flex min-h-screen bg-surface text-text-primary">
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
        <div className="flex items-center justify-between gap-2 border-b border-brand-light/50 bg-white px-4 py-2 text-xs font-medium text-brand-deep print:hidden">
          <div className="flex items-center gap-2">
            <Info className="h-4 w-4 shrink-0 text-brand-action" />
            <span>
              <strong>Datos de demostración</strong> — Proyecto académico
              Hostal La Bombonera (Chepén).
            </span>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle compact />
            <span className="hidden rounded-full bg-brand-action px-2.5 py-0.5 text-[11px] font-semibold text-white sm:inline-block">
              {roleLabel}
            </span>
          </div>
        </div>

        {/* Cabecera móvil */}
        <header className="flex items-center justify-between border-b border-border-subtle bg-white px-4 py-3 print:hidden lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Abrir menú"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-border-subtle text-brand-deep"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="text-sm font-bold text-brand-deep">
            Hostal La Bombonera
          </span>
          <span className="text-xs font-medium text-text-secondary">
            {roleLabel}
          </span>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
