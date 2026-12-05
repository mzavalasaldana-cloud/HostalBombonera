import { Suspense } from "react";
import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { PublicShell } from "@/components/public/public-shell";
import { NpsSurveyForm } from "@/components/public/nps-survey-form";
import { db } from "@/lib/db";
import { npsResponses } from "@/db/schema";
import { getCurrentLocale } from "@/lib/i18n-helpers";

export const metadata: Metadata = {
  title: "Encuesta de satisfacción | Hostal La Bombonera",
  robots: { index: false, follow: false },
};

async function EncuestaBody({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const [{ token }, locale] = await Promise.all([params, getCurrentLocale()]);
  const isEn = locale === "en";

  const [row] = await db
    .select()
    .from(npsResponses)
    .where(eq(npsResponses.token, token))
    .limit(1);

  if (!row) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12 text-center">
        <p className="text-sm text-text-secondary">
          {isEn
            ? "This survey link is invalid or expired."
            : "Este enlace de encuesta no es válido o ha expirado."}
        </p>
      </div>
    );
  }

  const googleReviewUrl =
    process.env.NEXT_PUBLIC_GOOGLE_REVIEW_URL?.trim() || "";

  return (
    <div className="mx-auto max-w-xl space-y-6 px-4 py-10">
      <div>
        <h1 className="text-2xl font-bold text-brand-deep sm:text-3xl">
          {isEn ? "How was your stay?" : "¿Cómo fue tu estadía?"}
        </h1>
        <p className="mt-1 text-sm text-text-secondary">
          {isEn
            ? "It takes less than 30 seconds."
            : "Responder te tomará menos de 30 segundos."}
        </p>
      </div>

      <NpsSurveyForm
        token={token}
        alreadySubmitted={Boolean(row.respondedAt)}
        googleReviewUrl={googleReviewUrl}
      />
    </div>
  );
}

export default function EncuestaPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <PublicShell>
      <Suspense fallback={<div className="mx-auto max-w-xl px-4 py-12" />}>
        <EncuestaBody params={params} />
      </Suspense>
    </PublicShell>
  );
}
