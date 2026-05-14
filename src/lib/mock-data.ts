import type { Airport, Airline, Flight, Seat } from "./types";

export const AIRPORTS: Airport[] = [
  { iata: "DEL", city: "New Delhi", name: "Indira Gandhi Intl", country: "India" },
  { iata: "BOM", city: "Mumbai", name: "Chhatrapati Shivaji", country: "India" },
  { iata: "BLR", city: "Bengaluru", name: "Kempegowda Intl", country: "India" },
  { iata: "MAA", city: "Chennai", name: "Chennai Intl", country: "India" },
  { iata: "HYD", city: "Hyderabad", name: "Rajiv Gandhi Intl", country: "India" },
  { iata: "CCU", city: "Kolkata", name: "Netaji Subhas Chandra", country: "India" },
  { iata: "GOI", city: "Goa", name: "Dabolim", country: "India" },
  { iata: "DXB", city: "Dubai", name: "Dubai Intl", country: "UAE" },
  { iata: "SIN", city: "Singapore", name: "Changi", country: "Singapore" },
  { iata: "LHR", city: "London", name: "Heathrow", country: "UK" },
  { iata: "JFK", city: "New York", name: "John F. Kennedy", country: "USA" },
  { iata: "NRT", city: "Tokyo", name: "Narita", country: "Japan" },
];

export const AIRLINES: Airline[] = [
  { code: "AI", name: "Air India", logoColor: "oklch(0.6 0.2 25)" },
  { code: "6E", name: "IndiGo", logoColor: "oklch(0.45 0.18 270)" },
  { code: "UK", name: "Vistara", logoColor: "oklch(0.45 0.1 290)" },
  { code: "SG", name: "SpiceJet", logoColor: "oklch(0.7 0.18 50)" },
  { code: "EK", name: "Emirates", logoColor: "oklch(0.55 0.2 25)" },
  { code: "SQ", name: "Singapore Airlines", logoColor: "oklch(0.4 0.15 250)" },
];

function iso(date: string, hour: number, min = 0) {
  const d = new Date(date);
  d.setHours(hour, min, 0, 0);
  return d.toISOString();
}

export function generateFlights(from: string, to: string, date: string): Flight[] {
  const origin = AIRPORTS.find((a) => a.iata === from) ?? AIRPORTS[0];
  const destination = AIRPORTS.find((a) => a.iata === to) ?? AIRPORTS[1];

  const baseList = [
    { airline: AIRLINES[1], h: 6, m: 30, dur: 135, stops: 0, base: 4299 },
    { airline: AIRLINES[0], h: 8, m: 15, dur: 145, stops: 0, base: 5499 },
    { airline: AIRLINES[2], h: 10, m: 45, dur: 130, stops: 0, base: 6299 },
    { airline: AIRLINES[3], h: 13, m: 0, dur: 160, stops: 1, base: 3899 },
    { airline: AIRLINES[1], h: 16, m: 20, dur: 135, stops: 0, base: 4799 },
    { airline: AIRLINES[4], h: 19, m: 45, dur: 140, stops: 0, base: 7299 },
    { airline: AIRLINES[5], h: 22, m: 10, dur: 150, stops: 0, base: 6899 },
  ];

  return baseList.map((f, i) => {
    const dep = iso(date, f.h, f.m);
    const arr = new Date(new Date(dep).getTime() + f.dur * 60_000).toISOString();
    return {
      id: `FL-${date}-${i}`,
      flightNumber: `${f.airline.code}${100 + i * 17}`,
      airline: f.airline,
      origin,
      destination,
      departure: dep,
      arrival: arr,
      durationMinutes: f.dur,
      stops: f.stops,
      aircraft: i % 2 === 0 ? "Airbus A320neo" : "Boeing 737 MAX",
      status: "ON_TIME",
      fares: {
        economy: f.base,
        business: Math.round(f.base * 2.6),
        first: Math.round(f.base * 4.2),
      },
      seatsAvailable: 40 + ((i * 7) % 60),
      totalSeats: 180,
    };
  });
}

export function generateSeatMap(flightId: string): Seat[] {
  const seats: Seat[] = [];
  const cols = ["A", "B", "C", "D", "E", "F"];
  // First (rows 1-2), Business (3-5), Economy (6-30)
  const rng = (i: number) => ((i * 9301 + 49297 + flightId.length) % 233280) / 233280;

  for (let row = 1; row <= 30; row++) {
    const seatClass = row <= 2 ? "FIRST" : row <= 5 ? "BUSINESS" : "ECONOMY";
    const priceMultiplier = seatClass === "FIRST" ? 4.2 : seatClass === "BUSINESS" ? 2.6 : 1;
    cols.forEach((col, ci) => {
      const r = rng(row * 10 + ci);
      const features: Seat["features"] = [];
      if (col === "A" || col === "F") features.push("WINDOW");
      else if (col === "C" || col === "D") features.push("AISLE");
      else features.push("MIDDLE");
      if (row === 12 || row === 1) features.push("EXTRA_LEGROOM");
      seats.push({
        seatId: row * 100 + ci,
        seatNumber: `${row}${col}`,
        id: `${row}${col}`,
        row,
        column: col,
        seatClass,
        features,
        status: r < 0.35 ? "BOOKED" : "AVAILABLE",
        priceMultiplier: features.includes("EXTRA_LEGROOM") ? priceMultiplier + 0.3 : priceMultiplier,
      });
    });
  }
  return seats;
}

export function generatePNR(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}
