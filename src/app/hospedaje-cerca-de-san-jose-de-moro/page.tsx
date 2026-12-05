import type { Metadata } from "next";
import { SeoLandingView } from "@/components/public/seo-landing-view";
import { getLandingBySlug } from "@/lib/marketing";

export async function generateMetadata(): Promise<Metadata> {
  const l = await getLandingBySlug("hospedaje-cerca-de-san-jose-de-moro");
  return {
    title:
      l?.metaTitle ||
      l?.title ||
      "Hospedaje cerca de San José de Moro | Hostal La Bombonera",
    description: l?.metaDescription || l?.intro || "",
  };
}

export default function HospedajeSanJoseMoroPage() {
  return <SeoLandingView slug="hospedaje-cerca-de-san-jose-de-moro" />;
}
