import { getPublicSiteUrl, HOSTEL_INFO } from "@/lib/public-data";

export function LodgingJsonLd() {
  const siteUrl = getPublicSiteUrl();
  const data = {
    "@context": "https://schema.org",
    "@type": "LodgingBusiness",
    name: HOSTEL_INFO.name,
    description: `${HOSTEL_INFO.slogan}. Habitaciones matrimoniales y dobles con cochera gratis, Wi-Fi, TV con Netflix y recepción 24 horas en Chepén.`,
    url: siteUrl,
    telephone: `+${HOSTEL_INFO.whatsappNumber}`,
    priceRange: "S/ 50 - S/ 70",
    address: {
      "@type": "PostalAddress",
      streetAddress: "Calle Arequipa 712",
      addressLocality: "Chepén",
      addressRegion: "La Libertad",
      addressCountry: "PE",
    },
    checkinTime: HOSTEL_INFO.checkInTime,
    checkoutTime: HOSTEL_INFO.checkOutTime,
    amenityFeature: [
      { "@type": "LocationFeatureSpecification", name: "Cochera gratis", value: true },
      { "@type": "LocationFeatureSpecification", name: "Wi-Fi gratis", value: true },
      { "@type": "LocationFeatureSpecification", name: "Recepción 24 horas", value: true },
      { "@type": "LocationFeatureSpecification", name: "TV con Netflix y YouTube", value: true },
      { "@type": "LocationFeatureSpecification", name: "Agua caliente", value: true },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
