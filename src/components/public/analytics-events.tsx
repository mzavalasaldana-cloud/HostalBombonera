"use client";

import { useEffect } from "react";
import { MessageCircle, Phone } from "lucide-react";
import { trackGaEvent } from "@/lib/analytics";

export function TrackRoomView({
  itemId,
  itemName,
  price,
}: {
  itemId: string;
  itemName: string;
  price: number;
}) {
  useEffect(() => {
    trackGaEvent("view_item", {
      currency: "PEN",
      value: price,
      items: [
        {
          item_id: itemId,
          item_name: itemName,
          price,
        },
      ],
    });
  }, [itemId, itemName, price]);

  return null;
}

export function WhatsAppTrackButton({
  href,
  label,
  itemName,
  className = "inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-brand-whatsapp px-5 py-3 text-sm font-semibold text-white hover:opacity-95",
}: {
  href: string;
  label: string;
  itemName?: string;
  className?: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() =>
        trackGaEvent("click_whatsapp", itemName ? { item_name: itemName } : {})
      }
      className={className}
    >
      <MessageCircle className="h-4 w-4" />
      {label}
    </a>
  );
}

export function CallTrackLink({
  href,
  label,
  className,
}: {
  href: string;
  label: string;
  className?: string;
}) {
  return (
    <a
      href={href}
      onClick={() => trackGaEvent("click_call")}
      className={className}
    >
      <Phone className="h-4 w-4" />
      {label}
    </a>
  );
}
