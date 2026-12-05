import { Suspense } from "react";
import { PublicHeader } from "./public-header";
import { PublicFooter } from "./public-footer";
import { WhatsAppFloat } from "./whatsapp-float";
import { CookieConsentAnalytics } from "./cookie-consent-analytics";
import { MobileStickyBar } from "./mobile-sticky-bar";
import { EnglishSuggestionBanner } from "./language-switcher";

export function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background pb-16 text-text-primary lg:pb-0">
      <EnglishSuggestionBanner />
      <PublicHeader />
      <main className="flex-1">{children}</main>
      <Suspense fallback={<div className="h-56 bg-brand-deep" />}>
        <PublicFooter />
      </Suspense>
      <WhatsAppFloat />
      <MobileStickyBar />
      <CookieConsentAnalytics />
    </div>
  );
}
