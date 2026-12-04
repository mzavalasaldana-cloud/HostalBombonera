import { PublicHeader } from "./public-header";
import { PublicFooter } from "./public-footer";
import { WhatsAppFloat } from "./whatsapp-float";

export function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-text-primary">
      <PublicHeader />
      <main className="flex-1">{children}</main>
      <PublicFooter />
      <WhatsAppFloat />
    </div>
  );
}
