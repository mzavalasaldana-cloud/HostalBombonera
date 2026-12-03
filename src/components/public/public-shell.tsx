import { PublicHeader } from "./public-header";
import { PublicFooter } from "./public-footer";
import { WhatsAppFloat } from "./whatsapp-float";

export function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#FBF6EE] text-[#2A1B1E]">
      <PublicHeader />
      <main className="flex-1">{children}</main>
      <PublicFooter />
      <WhatsAppFloat />
    </div>
  );
}
