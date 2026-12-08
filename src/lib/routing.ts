export type RouteProfile = "driving" | "foot";

export interface OsrmStep {
  distance: number;
  duration: number;
  name?: string;
  maneuver: {
    type: string;
    modifier?: string;
  };
}

export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

const MODIFIER_ES: Record<string, string> = {
  left: "a la izquierda",
  "slight left": "levemente a la izquierda",
  "sharp left": "cerrado a la izquierda",
  right: "a la derecha",
  "slight right": "levemente a la derecha",
  "sharp right": "cerrado a la derecha",
  straight: "recto",
  uturn: "en U",
};

const MODIFIER_EN: Record<string, string> = {
  left: "left",
  "slight left": "slight left",
  "sharp left": "sharp left",
  right: "right",
  "slight right": "slight right",
  "sharp right": "sharp right",
  straight: "straight",
  uturn: "U-turn",
};

export function translateOsrmManeuver(
  step: OsrmStep,
  locale: "es" | "en" = "es"
): string {
  const type = (step.maneuver.type || "").toLowerCase();
  const modifier = (step.maneuver.modifier || "").toLowerCase();
  const street = step.name?.trim() ? step.name.trim() : "";

  if (locale === "en") {
    const mod = MODIFIER_EN[modifier] ?? "";
    const onto = street ? ` onto ${street}` : "";
    switch (type) {
      case "depart":
        return street ? `Head out on ${street}` : "Start route";
      case "arrive":
        return "Arrive at destination";
      case "turn":
      case "end of road":
      case "fork":
        return `${mod ? `Turn ${mod}` : "Turn"}${onto}`;
      case "roundabout":
      case "rotary":
      case "roundabout turn":
        return `Enter roundabout${onto}`;
      case "exit roundabout":
        return `Exit roundabout${onto}`;
      case "merge":
        return `Merge${mod ? ` ${mod}` : ""}${onto}`;
      default:
        return `Continue${mod ? ` ${mod}` : ""}${onto}`;
    }
  }

  const mod = MODIFIER_ES[modifier] ?? "";
  const hacia = street ? ` hacia ${street}` : "";
  switch (type) {
    case "depart":
      return street ? `Sal por ${street}` : "Inicia el recorrido";
    case "arrive":
      return "Llegar al destino";
    case "turn":
    case "end of road":
    case "fork":
      return `${mod ? `Girar ${mod}` : "Girar"}${hacia}`;
    case "roundabout":
    case "rotary":
    case "roundabout turn":
      return `Entrar a la rotonda${hacia}`;
    case "exit roundabout":
      return `Salir de la rotonda${hacia}`;
    case "merge":
      return `Incorporarse${mod ? ` ${mod}` : ""}${hacia}`;
    default:
      return `Continuar${mod ? ` ${mod}` : ""}${hacia}`;
  }
}

export function formatRouteDistance(
  meters: number,
  locale: "es" | "en" = "es"
): string {
  const km = meters / 1000;
  if (km < 1) {
    return `${Math.round(meters)} m`;
  }
  return locale === "en" ? `${km.toFixed(1)} km` : `${km.toFixed(1).replace(".", ",")} km`;
}

export function formatRouteDuration(
  seconds: number,
  locale: "es" | "en" = "es"
): string {
  const mins = Math.max(1, Math.round(seconds / 60));
  if (mins < 60) {
    return `${mins} min`;
  }
  const h = Math.floor(mins / 60);
  const rem = mins % 60;
  return locale === "en" ? `${h} h ${rem} min` : `${h} h ${rem} min`;
}
