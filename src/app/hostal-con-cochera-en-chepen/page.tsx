import type { Metadata } from "next";
import { SeoLandingView } from "@/components/public/seo-landing-view";
import { getLandingBySlug } from "@/lib/marketing";

export async function generateMetadata(): Promise<Metadata> {
  const l = await getLandingBySlug("hostal-con-cochera-en-chepen");
  return {
    title:
      l?.metaTitle ||
      l?.title ||
      "Hostal con cochera en Chepén | Hostal La Bombonera",
    description: l?.metaDescription || l?.intro || "",
  };
}

export default function HostalCocheraChepenPage() {
  return <SeoLandingView slug="hostal-con-cochera-en-chepen" />;
}
