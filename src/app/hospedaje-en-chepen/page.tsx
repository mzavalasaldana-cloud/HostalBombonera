import type { Metadata } from "next";
import { SeoLandingView } from "@/components/public/seo-landing-view";
import { getLandingBySlug } from "@/lib/marketing";

export async function generateMetadata(): Promise<Metadata> {
  const l = await getLandingBySlug("hospedaje-en-chepen");
  return {
    title: l?.metaTitle || l?.title || "Hospedaje en Chepén | Hostal La Bombonera",
    description: l?.metaDescription || l?.intro || "",
  };
}

export default function HospedajeChepenPage() {
  return <SeoLandingView slug="hospedaje-en-chepen" />;
}
