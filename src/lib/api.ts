import { AIRLINES, AIRPORTS, generateFlights, generateSeatMap } from "./mock-data";
import type { Airline, Airport, BookingStatus, Flight, NotificationLog, Payment, Seat } from "./types";

const USE_MOCK = import.meta.env.VITE_USE_MOCK === "true";
const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "/api";

async function delay<T>(value: T, ms = 350): Promise<T> {
  return new Promise((r) => setTimeout(() => r(value), ms));
}

export interface SearchParams {
  from: string;
  to: string;
  date: string;
  passengers: number;
}

export interface LoginParams {
  email: string;
  password: string;
}

export interface SignupParams {
  name: string;
  email: string;
  password: string;
  phone: string;
  nationality: string;
  role: "STAFF" | "ADMIN" | "PASSENGER";
}

export interface AuthSession {
  token: string;
  tokenType: string;
  expiresIn: number;
  userId: number;
  name: string;
  email: string;
  role: string;
  provider: string;
  pictureUrl?: string | null;
}

export interface ResetPasswordParams {
  token: string;
  newPassword: string;
}

export interface BookingResponse {
  bookingId?: number;
  id?: number;
  pnrCode?: string;
  userId: number;
  flightId: number;
  tripType?: string;
  baseFare?: number;
  totalFare?: number;
  status: BookingStatus;
  bookedAt?: string;
}

type ApiErrorBody = {
  message?: string;
  error?: string;
};

type BackendFlight = {
  flightId: number;
  flightNumber: string;
  airlineId: number;
  originAirportCode: string;
  destinationAirportCode: string;
  departureTime: string;
  arrivalTime: string;
  durationMinutes: number;
  status: string;
  aircraftType: string;
  availableSeats: number;
  basePrice: number;
};

type BackendSeat = {
  seatId: number;
  flightId: number;
  seatNumber: string;
  seatClass: "ECONOMY" | "BUSINESS" | "FIRST";
  rowNumber: number;
  columnLabel: string;
  window: boolean;
  aisle: boolean;
  hasExtraLegroom: boolean;
  // Backend SeatStatus enum: AVAILABLE | HELD | CONFIRMED
  status: "AVAILABLE" | "HELD" | "CONFIRMED" | "BOOKED" | "BLOCKED";
  priceMultiplier: number;
};

async function readErrorMessage(response: Response, fallback: string): Promise<string> {
  const text = await response.text().catch(() => "");
  if (!text) return fallback;

  try {
    const parsed = JSON.parse(text) as ApiErrorBody;
    return parsed.message || parsed.error || fallback;
  } catch {
    return text;
  }
}

function airportFromCode(code: string): Airport {
  return AIRPORTS.find((airport) => airport.iata === code) ?? {
    iata: code,
    city: code,
    name: code,
    country: "",
  };
}

function airlineFromId(airlineId: number): Airline {
  return AIRLINES[(Math.max(airlineId, 1) - 1) % AIRLINES.length] ?? AIRLINES[0];
}

function mapFlight(flight: BackendFlight): Flight {
  const airline = airlineFromId(flight.airlineId);
  return {
    id: String(flight.flightId),
    flightNumber: flight.flightNumber,
    airline,
    origin: airportFromCode(flight.originAirportCode),
    destination: airportFromCode(flight.destinationAirportCode),
    departure: flight.departureTime,
    arrival: flight.arrivalTime,
    durationMinutes: flight.durationMinutes,
    totalSeats: flight.availableSeats + Math.floor(Math.random() * 50),
    stops: 0,
    aircraft: flight.aircraftType,
    status: flight.status as Flight["status"],
    fares: {
      economy: Math.round(flight.basePrice),
      business: Math.round(flight.basePrice * 2.6),
      first: Math.round(flight.basePrice * 4.2),
    },
    seatsAvailable: flight.availableSeats,
  };
}

function mapSeat(seat: BackendSeat): Seat {
  // Normalize backend status → frontend Seat status
  // Backend: AVAILABLE | HELD | CONFIRMED  →  Frontend: AVAILABLE | BOOKED
  const normalizedStatus: Seat["status"] =
    seat.status === "AVAILABLE" ? "AVAILABLE" : "BOOKED";
  return {
    seatId: seat.seatId,
    seatNumber: seat.seatNumber,
    id: seat.seatNumber,
    row: seat.rowNumber,
    column: seat.columnLabel,
    seatClass: seat.seatClass,
    features: [seat.window ? "WINDOW" : null, seat.aisle ? "AISLE" : null, seat.hasExtraLegroom ? "EXTRA_LEGROOM" : null].filter(Boolean) as Seat["features"],
    status: normalizedStatus,
    priceMultiplier: seat.priceMultiplier,
  };
}

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const { readAuth } = await import("./auth-store");
  const auth = readAuth();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options?.headers as Record<string, string>),
  };
  if (auth?.token) {
    headers["Authorization"] = `Bearer ${auth.token}`;
  }
  const response = await fetch(url, {
    ...options,
    headers,
  });
  if (!response.ok) {
    throw new Error(await readErrorMessage(response, `Request failed with status ${response.status}`));
  }
  if (response.status === 204 || response.headers.get("content-length") === "0") {
    return {} as T;
  }
  const text = await response.text();
  return text ? (JSON.parse(text) as T) : ({} as T);
}

export const api = {
  async login(params: LoginParams): Promise<AuthSession> {
    const response = await fetch(`${BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
    });
    if (!response.ok) {
      throw new Error(await readErrorMessage(response, "Invalid email or password."));
    }
    return response.json() as Promise<AuthSession>;
  },

  async signup(params: SignupParams): Promise<{ userId: number; name: string; email: string; provider: string; active: boolean; nationality: string; createdAt: string }> {
    const response = await fetch(`${BASE_URL}/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
    });
    if (!response.ok) {
      throw new Error(await readErrorMessage(response, "Unable to create account."));
    }
    return response.json();
  },

  async forgotPassword(email: string): Promise<{ message: string }> {
    const response = await fetch(`${BASE_URL}/auth/forgot-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    if (!response.ok) {
      throw new Error(await readErrorMessage(response, "Unable to send reset link."));
    }
    return response.json();
  },

  async resetPassword(params: ResetPasswordParams): Promise<{ message: string }> {
    const response = await fetch(`${BASE_URL}/auth/reset-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
    });
    if (!response.ok) {
      throw new Error(await readErrorMessage(response, "Unable to reset password."));
    }
    return response.json();
  },

  async searchFlights(params: SearchParams): Promise<Flight[]> {
    if (USE_MOCK) return delay(generateFlights(params.from, params.to, params.date));
    const query = new URLSearchParams({
      origin: params.from,
      destination: params.to,
      date: params.date,
    });
    const response = await fetchJson<BackendFlight[]>(`${BASE_URL}/flights/search?${query.toString()}`);
    return response.map(mapFlight);
  },

  async getFlight(id: string): Promise<Flight | null> {
    if (USE_MOCK) {
      const [, date] = id.split("-");
      const list = generateFlights("DEL", "BOM", date ?? new Date().toISOString().slice(0, 10));
      return delay(list.find((f) => f.id === id) ?? list[0]);
    }
    const flightId = Number(id);
    if (!Number.isFinite(flightId)) return null;
    const response = await fetchJson<BackendFlight>(`${BASE_URL}/flights/${flightId}`);
    return mapFlight(response);
  },

  async getSeatMap(flightId: string | number): Promise<Seat[]> {
    if (USE_MOCK) return delay(generateSeatMap(flightId as string));
    const response = await fetchJson<BackendSeat[]>(`${BASE_URL}/seats/flight/${flightId}/map`);
    return response.map(mapSeat);
  },

  async generateSeats(flightId: number): Promise<Seat[]> {
    const response = await fetchJson<BackendSeat[]>(`${BASE_URL}/seats/flight/${flightId}/generate`, {
      method: "POST"
    });
    return response.map(mapSeat);
  },

  async getAllFlights(): Promise<Flight[]> {
    if (USE_MOCK) return delay(generateFlights("DEL", "BOM", new Date().toISOString().slice(0, 10)));
    const response = await fetchJson<BackendFlight[]>(`${BASE_URL}/flights`);
    return response.map(mapFlight);
  },

  async updateFlightStatus(flightId: string, status: string): Promise<Flight> {
    if (USE_MOCK) {
      const flight = (await this.getFlight(flightId)) as Flight;
      if (flight) {
        flight.status = status as any;
      }
      return flight;
    }
    const response = await fetchJson<BackendFlight>(`${BASE_URL}/flights/${flightId}/status?${new URLSearchParams({ status })}`, {
      method: "PATCH",
    });
    return mapFlight(response);
  },

  async addFlight(flight: any): Promise<Flight> {
    if (USE_MOCK) return delay({ ...flight, id: "FL-NEW-1", status: "ON_TIME", fares: { economy: flight.basePrice || 1000 }, seatsAvailable: 100, totalSeats: 100, airline: airlineFromId(flight.airlineId || 1) } as Flight);
    const response = await fetchJson<BackendFlight>(`${BASE_URL}/flights`, {
      method: "POST",
      body: JSON.stringify(flight),
    });
    return mapFlight(response);
  },

  async createBooking(params: {
    flightId: number;
    userId?: number;
    baseFare?: number;
    tripType?: string;
    extraBaggageKg?: number;
    mealPreference?: string;
    contactEmail?: string;
    contactPhone?: string;
    passengerDetails?: unknown;
    fareClass?: string;
  }): Promise<BookingResponse> {
    return fetchJson<BookingResponse>(`${BASE_URL}/bookings`, {
      method: "POST",
      body: JSON.stringify({
        userId: params.userId,
        flightId: params.flightId,
        tripType: params.tripType ?? "ONE_WAY",
        baseFare: params.baseFare ?? 1,
        extraBaggageKg: params.extraBaggageKg ?? 0,
        mealPreference: params.mealPreference,
        contactEmail: params.contactEmail ?? "passenger@skybooker.local",
        contactPhone: params.contactPhone ?? "+910000000000",
        passengerDetails: Array.isArray(params.passengerDetails) ? params.passengerDetails.map((p: any) => ({
          ...p,
          dateOfBirth: p.dob || p.dateOfBirth,
          passportExpiry: p.passportExpiry || "2030-12-31", // default valid expiry
          passengerType: p.passengerType || "ADULT",
        })) : [],
      }),
    });
  },

  async getAllBookings(): Promise<BookingResponse[]> {
    if (USE_MOCK) return delay([{ bookingId: 1, id: 1, userId: 1, flightId: 1, status: "CONFIRMED" as BookingStatus }]);
    return fetchJson<BookingResponse[]>(`${BASE_URL}/bookings`);
  },

  async updateBookingStatus(bookingId: number, status: string): Promise<BookingResponse> {
    if (USE_MOCK) return delay({ bookingId, id: bookingId, userId: 1, flightId: 1, status: status as BookingStatus });
    return fetchJson<BookingResponse>(`${BASE_URL}/bookings/${bookingId}/status?${new URLSearchParams({ status })}`, {
      method: "PATCH",
    });
  },

  async createPayment(bookingId: number, amount: number): Promise<Payment> {
    return fetchJson<Payment>(`${BASE_URL}/payments`, {
      method: "POST",
      body: JSON.stringify({
        bookingId,
        amount: Math.round(amount * 100),
        currency: "inr",
      }),
    });
  },

  async simulatePayment(bookingId: number, amount: number, method: string): Promise<Payment> {
    return fetchJson<Payment>(`${BASE_URL}/payments/simulate?method=${method}`, {
      method: "POST",
      body: JSON.stringify({
        bookingId,
        amount: Math.round(amount * 100),
        currency: "inr",
      }),
    });
  },

  async getAllUsers(): Promise<AuthSession[]> {
    if (USE_MOCK) return delay([{ token: "mock", tokenType: "Bearer", expiresIn: 3600, userId: 1, name: "Admin", email: "admin@skybooker.local", role: "ADMIN", provider: "local" }]);
    return fetchJson<AuthSession[]>(`${BASE_URL}/users`);
  },

  async updateUserRole(userId: number, role: string): Promise<void> {
    await fetchJson(`${BASE_URL}/users/${userId}/role?role=${role}`, { method: "PATCH" });
  },

  async updateUserStatus(userId: number, active: boolean): Promise<void> {
    await fetchJson(`${BASE_URL}/users/${userId}/status?active=${active}`, { method: "PATCH" });
  },

  async deleteUser(userId: number): Promise<void> {
    await fetchJson(`${BASE_URL}/users/${userId}`, { method: "DELETE" });
  },

  async getNotifications(userId: number): Promise<NotificationLog[]> {
    return fetchJson<NotificationLog[]>(`${BASE_URL}/notifications/user/${userId}`);
  },

  async getUnreadCount(userId: number): Promise<number> {
    return fetchJson<number>(`${BASE_URL}/notifications/user/${userId}/unread-count`);
  },

  async markNotificationRead(id: number): Promise<NotificationLog> {
    return fetchJson<NotificationLog>(`${BASE_URL}/notifications/${id}/read`, { method: "PATCH" });
  },

  async markAllNotificationsRead(userId: number): Promise<void> {
    await fetchJson<NotificationLog[]>(`${BASE_URL}/notifications/user/${userId}/read-all`, { method: "PATCH" });
  },
 
  async getPassengersByBooking(bookingId: number | string): Promise<any[]> {
    return fetchJson<any[]>(`${BASE_URL}/passengers/booking/${bookingId}`);
  },
};
