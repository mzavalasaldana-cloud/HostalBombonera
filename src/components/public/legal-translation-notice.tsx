"use client";

import { useLocale, useTranslations } from "next-intl";

export function LegalTranslationNotice() {
  const locale = useLocale();
  const t = useTranslations("common");
  if (locale !== "en") return null;

  return (
    <div className="mb-6 rounded-xl border border-brand-light bg-surface px-4 py-3 text-xs font-medium text-brand-deep">
      {t("legalRefNote")}
    </div>
  );
}

export function ComplaintsTranslationNotice() {
  const locale = useLocale();
  const t = useTranslations("legal");
  if (locale !== "en") return null;

  return (
    <div className="mb-6 rounded-xl border border-brand-light bg-surface px-4 py-3 text-xs font-medium text-brand-deep">
      {t("complaintsNote")}
    </div>
  );
}
