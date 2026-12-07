"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowRight, Store } from "lucide-react";

export function BarStoreServiceCard({
  schedule,
  scheduleConfigured = false,
}: {
  schedule?: { openTime: string; closeTime: string; enabled: boolean };
  scheduleConfigured?: boolean;
}) {
  const t = useTranslations("servicesBar");

  return (
    <div className="space-y-2.5">
      <article className="flex flex-col justify-between gap-4 rounded-2xl border border-border-subtle bg-white p-6 shadow-xs sm:flex-row sm:items-center">
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-action text-white">
            <Store className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-brand-deep">{t("title")}</h3>
            <p className="text-sm text-text-primary">{t("description")}</p>
            <p className="text-xs text-text-secondary">{t("roomChargeNote")}</p>
            {scheduleConfigured && schedule?.enabled ? (
              <p className="text-xs font-semibold text-brand-action">
                {t("scheduleLabel", {
                  open: schedule.openTime,
                  close: schedule.closeTime,
                })}
              </p>
            ) : null}
          </div>
        </div>

        <Link
          href="/bar-y-tienda"
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-lg bg-brand-action px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-brand-action-hover"
        >
          {t("cta")}
          <ArrowRight className="h-4 w-4" />
        </Link>
      </article>

      <p
        role="note"
        className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200"
      >
        {t("legalNotice")}
      </p>
    </div>
  );
}
