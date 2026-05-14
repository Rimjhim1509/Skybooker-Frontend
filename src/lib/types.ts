// Type definitions matching the SkyBooker backend (Spring Boot DTOs)
export type SeatClass = "ECONOMY" | "BUSINESS" | "FIRST";
export type FlightStatus = "ON_TIME" | "DELAYED" | "CANCELLED" | "DEPARTED" | "ARRIVED" | "SCHEDULED" | "BOARDING";
export type SeatFeature = "WINDOW" | "AISLE" | "MIDDLE" | "EXTRA_LEGROOM";
export type SeatStatus = "AVAILABLE" | "BOOKED" | "BLOCKED";
export type BookingStatus = "PENDING" | "CONFIRMED" | "CANCELLED" | "COMPLETED" | "NO_SHOW";

export type { AuthSession } from "./api";

export interface Airport {
  iata: string;
  city: string;
  name: string;
  country: string;
}

export interface Airline {
  code: string;
  name: string;
  logoColor: string;
}

export interface FareBreakdown {
  economy: number;
  business: number;
  first: number;
}

export interface Flight {
  id: string;
  flightNumber: string;
  airline: Airline;
  origin: Airport;
  destination: Airport;
  departure: string; 
  arrival: string;   
  durationMinutes: number;
  stops: number;
  aircraft: string;
  status: FlightStatus;
  fares: FareBreakdown;
  seatsAvailable: number;
  totalSeats: number;
}

export interface Seat {
  seatId: number;
  seatNumber: string;
  id: string; // Used by UI (maps to seatNumber)
  row: number;
  column: string; 
  seatClass: SeatClass;
  features: SeatFeature[];
  status: SeatStatus;
  priceMultiplier: number;
}

export interface Passenger {
  title: "Mr" | "Ms" | "Mrs" | "Mx";
  firstName: string;
  lastName: string;
  dob: string;
  gender: "M" | "F" | "O";
  passportNumber: string;
  nationality: string;
  mealPreference: "VEG" | "NON_VEG" | "JAIN" | "VEGAN";
}

export interface NotificationLog {
  id: number;
  userId: number;
  bookingId: number;
  type: "EMAIL" | "SMS" | "PUSH" | "IN_APP";
  recipient: string;
  subject: string;
  message: string;
  sentAt: string;
  read: boolean;
}

export type PaymentStatus = "PENDING" | "SUCCESS" | "FAILED" | "REFUNDED" | "REQUIRES_ACTION";

export interface Payment {
  paymentId: number;
  bookingId: number;
  userId: number;
  amount: number;
  currency: string;
  status: PaymentStatus;
  stripeIntentId: string;
  clientSecret?: string;
  paymentMethod?: string;
  createdAt: string;
  updatedAt: string;
}
