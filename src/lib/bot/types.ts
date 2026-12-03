import type { RoomTypeCode } from "@/db/schema";

export type BotStateName =
  | "MENU"
  | "BOOK_CHECK_IN"
  | "BOOK_NIGHTS"
  | "BOOK_ROOM_TYPE"
  | "BOOK_GUESTS"
  | "BOOK_NAME"
  | "BOOK_PRIVACY"
  | "BOOK_PROMO"
  | "BOOK_INVOICE"
  | "BOOK_RUC"
  | "BOOK_PAYMENT"
  | "BOOK_ARRIVAL_TIME"
  | "HANDOFF"
  | "COMPLETED";

export interface AvailableTypeSnapshot {
  roomTypeId: string;
  code: RoomTypeCode;
  name: string;
  capacity: number;
  basePrice: number;
  total: number;
  availableCount: number;
}

export interface BotData {
  checkIn?: string;
  nights?: number;
  checkOut?: string;
  availableTypes?: AvailableTypeSnapshot[];
  roomTypeId?: string;
  roomTypeCode?: RoomTypeCode;
  roomTypeName?: string;
  capacity?: number;
  basePrice?: number;
  total?: number;
  deposit?: number;
  adults?: number;
  firstName?: string;
  lastName?: string;
  acceptPrivacy?: boolean;
  acceptPromotions?: boolean;
  invoiceType?: "boleta" | "factura";
  ruc?: string | null;
  arrivalTime?: string | null;
  paymentMode?: "yape_plin" | "recepcion";
  reservationCode?: string;
}

export interface BotConversationInput {
  id: string;
  phone: string;
  guestId: string | null;
  state: string;
  data: Record<string, unknown>;
  handoff: boolean;
  unknownCount: number;
}

export interface BotIncomingMessage {
  body: string;
  interactiveId?: string | null;
}

export type BotReply =
  | {
      type: "text";
      body: string;
    }
  | {
      type: "buttons";
      body: string;
      buttons: Array<{ id: string; title: string }>;
    }
  | {
      type: "list";
      body: string;
      buttonLabel: string;
      rows: Array<{ id: string; title: string; description?: string }>;
    };

export type BotAction =
  | {
      type: "REVOKE_PROMOTIONS";
      phone: string;
    }
  | {
      type: "NOTIFY_HANDOFF";
      phone: string;
      reason: "solicitud_cliente" | "mensajes_no_entendidos";
    }
  | {
      type: "CREATE_WHATSAPP_RESERVATION";
      payload: {
        phone: string;
        roomTypeId: string;
        checkIn: string;
        checkOut: string;
        adults: number;
        firstName: string;
        lastName: string;
        acceptPrivacy: boolean;
        acceptPromotions: boolean;
        invoiceType: "boleta" | "factura";
        ruc: string | null;
        paymentMode: "yape_plin" | "recepcion";
        arrivalTime: string | null;
      };
    };

export interface BotDeps {
  now: Date;
  appUrl: string;
  hostelInfo: {
    name: string;
    address: string;
    reference: string;
    phone: string;
    checkInTime: string;
    checkOutTime: string;
  };
  faq: ReadonlyArray<{ question: string; answer: string }>;
  roomTypesSummary: ReadonlyArray<{
    code: RoomTypeCode;
    name: string;
    basePrice: number;
    capacity: number;
  }>;
  checkAvailability: (params: {
    checkIn: string;
    checkOut: string;
    guestsCount?: number;
  }) => Promise<AvailableTypeSnapshot[]>;
}

export interface BotHandleResult {
  replies: BotReply[];
  newState: BotStateName;
  newData: BotData;
  newHandoff: boolean;
  newUnknownCount: number;
  actions: BotAction[];
}
