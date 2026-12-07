import { getPublicSiteUrl } from "@/lib/public-constants";
import { getPublicHostelData } from "@/lib/public-data";
import { formatMoney } from "@/lib/money";

export async function LodgingJsonLd() {
  const siteUrl = getPublicSiteUrl();
  const { info, roomTypes, minPrice, maxPrice } = await getPublicHostelData();

  const data = {
    "@context": "https://schema.org",
    "@type": "Hotel",
    name: info.name,
    description: `${info.slogan}. Habitaciones matrimoniales y dobles con cochera gratis, Wi-Fi, TV con Netflix y recepción 24 horas en Chepén.`,
    url: siteUrl,
    image: `${siteUrl}/fotos/hero-hostal.jpg`,
    telephone: `+${info.whatsappNumber}`,
    priceRange: `${formatMoney(minPrice)} - ${formatMoney(maxPrice)}`,
    address: {
      "@type": "PostalAddress",
      streetAddress: info.address,
      addressLocality: "Chepén",
      addressRegion: "La Libertad",
      addressCountry: "PE",
    },
    ...(info.checkInTime ? { checkinTime: info.checkInTime } : {}),
    ...(info.checkOutTime ? { checkoutTime: info.checkOutTime } : {}),
    makesOffer: roomTypes.map((rt) => ({
      "@type": "Offer",
      name: rt.name,
      description: rt.description,
      priceCurrency: "PEN",
      price: rt.basePrice.toFixed(2),
      url: `${siteUrl}/habitaciones/${rt.slug}`,
      availability: "https://schema.org/InStock",
    })),
    amenityFeature: [
      { "@type": "LocationFeatureSpecification", name: "Cochera gratis", value: true },
      { "@type": "LocationFeatureSpecification", name: "Wi-Fi gratis", value: true },
      { "@type": "LocationFeatureSpecification", name: "Recepción 24 horas", value: true },
      { "@type": "LocationFeatureSpecification", name: "TV con Netflix y YouTube", value: true },
      { "@type": "LocationFeatureSpecification", name: "Agua caliente", value: true },
      { "@type": "LocationFeatureSpecification", name: "Bar y tienda", value: true },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
