// Tiny localStorage-backed booking store so flow data survives across routes.
// Replace with TanStack Query + REST calls when wiring to Spring Boot.
import type { Flight, Passenger, Seat } from "./types";

const KEY = "skybooker:flow";

export interface BookingFlow {
  flight?: Flight;
  selectedSeats?: Seat[];
  fareClass?: "ECONOMY" | "BUSINESS" | "FIRST";
  passengers?: Passenger[];
  contactEmail?: string;
  contactPhone?: string;
  extraBaggageKg?: number;
  pnr?: string;
}

export function readFlow(): BookingFlow {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(window.localStorage.getItem(KEY) || "{}");
  } catch {
    return {};
  }
}

export function writeFlow(patch: Partial<BookingFlow>) {
  if (typeof window === "undefined") return;
  const current = readFlow();
  window.localStorage.setItem(KEY, JSON.stringify({ ...current, ...patch }));
}

export function clearFlow() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(KEY);
}
