import { PublicHeader } from "./public-header";
import { PublicFooter } from "./public-footer";
import { WhatsAppFloat } from "./whatsapp-float";
import { CookieConsentAnalytics } from "./cookie-consent-analytics";

export function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-text-primary">
      <PublicHeader />
      <main className="flex-1">{children}</main>
      <PublicFooter />
      <WhatsAppFloat />
      <CookieConsentAnalytics />
    </div>
  );
}
