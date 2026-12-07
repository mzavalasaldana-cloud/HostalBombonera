"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { CalendarCheck, Hotel, Lock, Menu, MessageCircle, X } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { LanguageSwitcher } from "./language-switcher";
import { trackGaEvent } from "@/lib/analytics";
import { buildPublicWhatsAppUrl } from "@/lib/public-constants";

const LINKS = [
  { key: "home", href: "/" },
  { key: "rooms", href: "/habitaciones" },
  { key: "services", href: "/servicios" },
  { key: "store", href: "/bar-y-tienda" },
  { key: "location", href: "/ubicacion" },
  { key: "guide", href: "/blog" },
  { key: "reviews", href: "/resenas" },
  { key: "myBooking", href: "/mi-reserva" },
] as const;

function stripLocalePrefix(pathname: string): string {
  if (pathname === "/es" || pathname === "/en") return "/";
  if (pathname.startsWith("/es/") || pathname.startsWith("/en/")) {
    return pathname.slice(3) || "/";
  }
  return pathname || "/";
}

function isLinkActive(currentPath: string, href: string): boolean {
  const clean = stripLocalePrefix(currentPath);
  if (href === "/") return clean === "/";
  return clean === href || clean.startsWith(`${href}/`);
}

export function PublicHeader() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname() || "/";
  const t = useTranslations("nav");
  const tMobile = useTranslations("mobileBar");
  const drawerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtnRef.current?.focus();

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
        return;
      }
      if (e.key === "Tab" && drawerRef.current) {
        const focusables = drawerRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), select:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  function closeDrawer() {
    setOpen(false);
    triggerRef.current?.focus();
  }

  const waUrl = buildPublicWhatsAppUrl();

  return (
    <>
      <header className="sticky top-0 z-40 w-full max-w-full border-b border-border-subtle bg-white/95 backdrop-blur-xs dark:bg-[#0D1B2A]/95">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:px-4">
          {/* Izquierda móvil: botón hamburguesa */}
          <div className="flex min-w-0 items-center gap-2">
            <button
              ref={triggerRef}
              type="button"
              onClick={() => setOpen(true)}
              aria-expanded={open}
              aria-controls="mobile-nav-drawer"
              aria-label="Abrir menú"
              className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-border-subtle text-brand-deep transition-colors duration-150 hover:bg-[#E3F1FB] dark:text-[#F0F4F8] dark:hover:bg-[#1E6FA8]/20 xl:hidden motion-reduce:transition-none"
            >
              <Menu className="h-5 w-5" />
            </button>

            <Link
              href="/"
              className="flex min-h-[44px] min-w-0 items-center gap-2 text-brand-deep dark:text-[#F0F4F8]"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-action text-white sm:h-10 sm:w-10">
                <Hotel className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <span className="block truncate text-sm font-bold leading-tight sm:text-base">
                  Hostal La Bombonera
                </span>
                <span className="block truncate text-[11px] font-medium text-text-secondary">
                  Chepén · Centro
                </span>
              </div>
            </Link>
          </div>

          {/* Navegación escritorio (>=1024px) con recuadros visibles y activo marcado */}
          <nav
            aria-label="Navegación principal"
            className="hidden items-center gap-1 xl:flex"
          >
            {LINKS.map((item) => {
              const active = isLinkActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative whitespace-nowrap rounded-lg px-3 py-2 text-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-light motion-reduce:transition-none ${
                    active
                      ? "border-b-2 border-[#5AB0E6] bg-[#E3F1FB] font-semibold text-[#0F3D5E] dark:bg-[#1E6FA8]/20 dark:text-[#F0F4F8]"
                      : "font-medium text-text-primary hover:bg-[#E3F1FB] hover:text-[#0F3D5E] focus-visible:bg-[#E3F1FB] dark:hover:bg-[#1E6FA8]/20 dark:hover:text-[#F0F4F8] dark:focus-visible:bg-[#1E6FA8]/20"
                  }`}
                >
                  {t(item.key)}
                </Link>
              );
            })}

            <div className="ml-1 flex items-center gap-1.5">
              <LanguageSwitcher />
              <ThemeToggle compact />
              <Link
                href="/reservar"
                className="inline-flex min-h-[42px] items-center rounded-lg bg-brand-action px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors duration-150 hover:bg-brand-action-hover motion-reduce:transition-none"
              >
                {t("book")}
              </Link>
            </div>
          </nav>

          {/* Derecha móvil (<1024px): botón Reservar compacto */}
          <div className="flex shrink-0 items-center xl:hidden">
            <Link
              href="/reservar"
              className="inline-flex min-h-[40px] items-center rounded-lg bg-brand-action px-3 py-2 text-xs font-semibold text-white transition-colors duration-150 hover:bg-brand-action-hover sm:px-3.5 sm:text-sm motion-reduce:transition-none"
            >
              {t("book")}
            </Link>
          </div>
        </div>
      </header>

      {/* Drawer lateral móvil desde la izquierda (<1024px) */}
      {open ? (
        <div
          id="mobile-nav-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Menú móvil"
          className="fixed inset-0 z-50 flex xl:hidden"
        >
          {/* Fondo oscurecido clicable para cerrar */}
          <div
            aria-hidden="true"
            onClick={closeDrawer}
            className="fixed inset-0 bg-black/60 backdrop-blur-[1px] transition-opacity duration-150 motion-reduce:transition-none"
          />

          {/* Panel lateral izquierdo */}
          <div
            ref={drawerRef}
            className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r border-border-subtle bg-white shadow-2xl dark:bg-[#0D1B2A]"
          >
            <div className="flex items-center justify-between border-b border-border-subtle px-4 py-3">
              <span className="text-sm font-bold text-brand-deep dark:text-[#F0F4F8]">
                Hostal La Bombonera
              </span>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={closeDrawer}
                aria-label="Cerrar menú"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-border-subtle text-brand-deep hover:bg-[#E3F1FB] dark:text-[#F0F4F8] dark:hover:bg-[#1E6FA8]/20"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav
              aria-label="Navegación móvil"
              className="flex-1 space-y-1.5 overflow-y-auto px-3 py-4"
            >
              {LINKS.map((item) => {
                const active = isLinkActive(pathname, item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setOpen(false)}
                    className={`flex min-h-[44px] items-center rounded-lg px-3 py-2 text-sm transition-colors duration-150 motion-reduce:transition-none ${
                      active
                        ? "border-b-2 border-[#5AB0E6] bg-[#E3F1FB] font-semibold text-[#0F3D5E] dark:bg-[#1E6FA8]/20 dark:text-[#F0F4F8]"
                        : "font-medium text-text-primary hover:bg-[#E3F1FB] hover:text-[#0F3D5E] dark:hover:bg-[#1E6FA8]/20 dark:hover:text-[#F0F4F8]"
                    }`}
                  >
                    {t(item.key)}
                  </Link>
                );
              })}

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-4">
                <div className="flex items-center gap-2">
                  <LanguageSwitcher />
                  <ThemeToggle compact />
                </div>
                <Link
                  href="/login"
                  onClick={() => setOpen(false)}
                  aria-label="Acceso personal"
                  title="Acceso personal"
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-border-subtle text-text-secondary hover:bg-surface hover:text-brand-deep"
                >
                  <Lock className="h-4 w-4" />
                </Link>
              </div>
            </nav>

            <div className="space-y-2 border-t border-border-subtle p-4">
              <Link
                href="/reservar"
                onClick={() => setOpen(false)}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-brand-action px-4 py-2 text-sm font-semibold text-white hover:bg-brand-action-hover"
              >
                <CalendarCheck className="h-4 w-4" />
                {t("book")}
              </Link>
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  trackGaEvent("click_whatsapp", { source: "mobile_drawer" });
                  setOpen(false);
                }}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#1A7F4B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#14653b]"
              >
                <MessageCircle className="h-4 w-4" />
                {tMobile("whatsapp")}
              </a>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
