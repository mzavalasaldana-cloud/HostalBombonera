"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Hotel, Menu, X } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { LanguageSwitcher } from "./language-switcher";

const LINKS = [
  { key: "home", href: "/" },
  { key: "rooms", href: "/habitaciones" },
  { key: "services", href: "/servicios" },
  { key: "store", href: "/bar-y-tienda" },
  { key: "location", href: "/ubicacion" },
  { key: "guide", href: "/blog" },
  { key: "reviews", href: "/resenas" },
] as const;

export function PublicHeader() {
  const [open, setOpen] = useState(false);
  const t = useTranslations("nav");

  return (
    <header className="sticky top-0 z-40 border-b border-border-subtle bg-white/95 backdrop-blur-xs dark:bg-[#0B1B2B]/95">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link
          href="/"
          className="flex min-h-[44px] items-center gap-2.5 text-brand-deep"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-action text-white">
            <Hotel className="h-5 w-5" />
          </span>
          <div>
            <span className="block text-base font-bold leading-tight">
              Hostal La Bombonera
            </span>
            <span className="block text-[11px] font-medium text-text-secondary">
              Chepén · Centro
            </span>
          </div>
        </Link>

        {/* Navegación escritorio */}
        <nav
          aria-label="Navegación principal"
          className="hidden items-center gap-3 lg:flex"
        >
          {LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="whitespace-nowrap text-sm font-medium text-text-primary transition hover:text-brand-action"
            >
              {t(item.key)}
            </Link>
          ))}
          <LanguageSwitcher />
          <ThemeToggle compact />
          <Link
            href="/reservar"
            className="inline-flex min-h-[44px] items-center rounded-lg bg-brand-action px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-brand-action-hover"
          >
            {t("book")}
          </Link>
        </nav>

        {/* Acciones móviles */}
        <div className="flex items-center gap-1.5 lg:hidden">
          <LanguageSwitcher />
          <ThemeToggle compact />
          <Link
            href="/reservar"
            className="inline-flex min-h-[44px] items-center rounded-lg bg-brand-action px-3.5 py-2 text-sm font-semibold text-white hover:bg-brand-action-hover"
          >
            {t("book")}
          </Link>
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            aria-expanded={open}
            aria-label={open ? "Cerrar menú" : "Abrir menú"}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-border-subtle text-brand-deep"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Menú móvil desplegable */}
      {open ? (
        <nav
          aria-label="Menú móvil"
          className="border-t border-border-subtle bg-white px-4 py-3 dark:bg-[#0B1B2B] lg:hidden"
        >
          <ul className="space-y-1">
            {LINKS.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-text-primary hover:bg-surface"
                >
                  {t(item.key)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
    </header>
  );
}
