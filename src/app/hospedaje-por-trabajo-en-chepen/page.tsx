import type { Metadata } from "next";
import { SeoLandingView } from "@/components/public/seo-landing-view";
import { getLandingBySlug } from "@/lib/marketing";

export async function generateMetadata(): Promise<Metadata> {
  const l = await getLandingBySlug("hospedaje-por-trabajo-en-chepen");
  return {
    title:
      l?.metaTitle ||
      l?.title ||
      "Hospedaje por trabajo en Chepén | Hostal La Bombonera",
    description: l?.metaDescription || l?.intro || "",
  };
}

export default function HospedajeTrabajoChepenPage() {
  return <SeoLandingView slug="hospedaje-por-trabajo-en-chepen" />;
}
