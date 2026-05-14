import { createFileRoute, Link, useNavigate, redirect } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { z } from "zod";

const zodValidator = <T extends z.ZodTypeAny>(schema: T) => (input: unknown): z.infer<T> => schema.parse(input);
const fallback = <T extends z.ZodTypeAny>(schema: T, value: z.infer<T>) => schema.catch(value) as unknown as T;
import { ArrowRight, Plane, Clock, Filter } from "lucide-react";
import { SiteHeader, SiteFooter } from "@/components/site-chrome";
import { api } from "@/lib/api";
import type { Flight } from "@/lib/types";
import { formatDate, formatDuration, formatINR, formatTime } from "@/lib/format";
import { writeFlow } from "@/lib/booking-store";
import { AIRLINES } from "@/lib/mock-data";
import { readAuth } from "@/lib/auth-store";

const searchSchema = z.object({
  from: fallback(z.string(), "DEL").default("DEL"),
  to: fallback(z.string(), "BOM").default("BOM"),
  date: fallback(z.string(), new Date().toISOString().slice(0, 10)).default(new Date().toISOString().slice(0, 10)),
  passengers: fallback(z.number(), 1).default(1),
});

export const Route = createFileRoute("/flights")({
  validateSearch: zodValidator(searchSchema),
  beforeLoad: () => {
    const auth = readAuth();
    if (auth?.role === "ADMIN" || auth?.role === "STAFF") {
      throw redirect({ to: "/staff" });
    }
  },
  head: () => ({ meta: [{ title: "Available flights — SkyBooker" }] }),
  component: FlightsPage,
});

function FlightsPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const [flights, setFlights] = useState<Flight[] | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [selectedFlightId, setSelectedFlightId] = useState<string | null>(null);
  const [maxPrice, setMaxPrice] = useState(50000);
  const [airlines, setAirlines] = useState<string[]>([]);
  const [timeBucket, setTimeBucket] = useState<"any" | "morning" | "afternoon" | "evening">("any");
  const [sort, setSort] = useState<"price" | "duration" | "departure">("price");
  const priceFloor = 2000;
  const priceCeiling = 50000;

  useEffect(() => {
    setFlights(null);
    setSearchError(null);
    setSelectedFlightId(null);
    api.searchFlights(search)
      .then(setFlights)
      .catch((err) => {
        console.error("Flight search failed:", err);
        setSearchError(err instanceof Error ? err.message : "Unable to reach the flight service.");
        setFlights([]);
      });
  }, [search.from, search.to, search.date, search.passengers]);

  const filtered = useMemo(() => {
    if (!flights) return [];
    return flights
      .filter((f) => f.fares.economy <= maxPrice)
      .filter((f) => airlines.length === 0 || airlines.includes(f.airline.code))
      .filter((f) => {
        if (timeBucket === "any") return true;
        const h = new Date(f.departure).getHours();
        if (timeBucket === "morning") return h < 12;
        if (timeBucket === "afternoon") return h >= 12 && h < 18;
        return h >= 18;
      })
      .sort((a, b) => {
        if (sort === "price") return a.fares.economy - b.fares.economy;
        if (sort === "duration") return a.durationMinutes - b.durationMinutes;
        return new Date(a.departure).getTime() - new Date(b.departure).getTime();
      });
  }, [flights, maxPrice, airlines, timeBucket, sort]);

  const selectedFlight = useMemo(
    () => filtered.find((flight) => flight.id === selectedFlightId) ?? null,
    [filtered, selectedFlightId],
  );
  const priceProgress = Math.round(((maxPrice - priceFloor) / (priceCeiling - priceFloor)) * 100);

  const onSelect = (f: Flight, fareClass: "ECONOMY" | "BUSINESS" | "FIRST") => {
    writeFlow({ flight: f, fareClass, selectedSeats: [] });
    navigate({ to: "/seats" });
  };

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />

      {/* Search summary bar */}
      <div className="bg-gradient-dusk text-white">
        <div className="container mx-auto px-6 py-6 flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-3 text-lg font-display font-semibold">
            <span>{search.from}</span>
            <Plane className="w-5 h-5 text-accent rotate-90" />
            <span>{search.to}</span>
          </div>
          <span className="text-white/70 text-sm">{formatDate(search.date)} · {search.passengers} passenger{search.passengers > 1 ? "s" : ""}</span>
          <Link to="/" className="ml-auto text-sm underline underline-offset-4 hover:text-accent">Modify search</Link>
        </div>
      </div>

      <div className="container mx-auto px-6 py-8 grid lg:grid-cols-[280px_1fr] gap-8">
        {/* Filters */}
        <aside className="space-y-6">
          <div className="p-5 rounded-2xl border border-border bg-card shadow-card">
            <div className="flex items-center gap-2 mb-4 font-display font-semibold">
              <Filter className="w-4 h-4" /> Filters
            </div>

            <div className="space-y-5 text-sm">
              <div>
                <div className="flex items-center justify-between gap-3 mb-2">
                  <label className="font-medium">Max price</label>
                  <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold text-foreground">
                    {formatINR(maxPrice)}
                  </span>
                </div>
                <input
                  type="range"
                  min={priceFloor}
                  max={priceCeiling}
                  step={500}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(+e.target.value)}
                  className="w-full"
                  style={{
                    background: `linear-gradient(to right, oklch(0.78 0.16 65) 0%, oklch(0.78 0.16 65) ${priceProgress}%, oklch(0.92 0.01 250) ${priceProgress}%, oklch(0.92 0.01 250) 100%)`,
                  }}
                />
                <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                  <span>{formatINR(priceFloor)}</span>
                  <span>Showing flights up to {formatINR(maxPrice)}</span>
                  <span>{formatINR(priceCeiling)}</span>
                </div>
              </div>

              <div>
                <label className="font-medium block mb-2">Departure time</label>
                <div className="grid grid-cols-2 gap-2">
                  {(["any", "morning", "afternoon", "evening"] as const).map((b) => (
                    <button key={b} onClick={() => setTimeBucket(b)} className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors ${timeBucket === b ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-muted"}`}>{b[0].toUpperCase() + b.slice(1)}</button>
                  ))}
                </div>
              </div>

              <div>
                <label className="font-medium block mb-2">Airlines</label>
                <div className="space-y-2">
                  {AIRLINES.map((a) => (
                    <label key={a.code} className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" checked={airlines.includes(a.code)} onChange={(e) => setAirlines((cur) => e.target.checked ? [...cur, a.code] : cur.filter((x) => x !== a.code))} className="accent-[oklch(0.78_0.16_65)]" />
                      <span className="w-2 h-2 rounded-full" style={{ background: a.logoColor }} />
                      <span>{a.name}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* Results */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-muted-foreground">{flights ? `${filtered.length} flights` : "Searching…"}</p>
            <select value={sort} onChange={(e) => setSort(e.target.value as any)} className="text-sm bg-card border border-border rounded-lg px-3 py-2">
              <option value="price">Sort: Cheapest</option>
              <option value="duration">Sort: Fastest</option>
              <option value="departure">Sort: Earliest</option>
            </select>
          </div>

          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px] items-start">
            <div className="space-y-3">
              {!flights && Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-32 rounded-2xl bg-muted animate-pulse" />
              ))}
              {filtered.map((f) => (
                <FlightCard
                  key={f.id}
                  flight={f}
                  onSelect={onSelect}
                  onActivate={() => setSelectedFlightId(f.id)}
                  isSelected={selectedFlightId === f.id}
                />
              ))}
              {searchError && (
                <div className="text-center py-16">
                  <p className="font-medium text-destructive">Could not load flights from the backend.</p>
                  <p className="text-sm text-muted-foreground mt-2">{searchError}</p>
                </div>
              )}
              {flights && filtered.length === 0 && !searchError && (
                <div className="text-center py-16 text-muted-foreground">
                  No flights found for {search.from} to {search.to} on {formatDate(search.date)}.
                </div>
              )}
            </div>

            <aside className="xl:sticky xl:top-6">
              {selectedFlight ? (
                <FlightDetailsPanel flight={selectedFlight} onClose={() => setSelectedFlightId(null)} />
              ) : (
                <div className="rounded-2xl border border-dashed border-border bg-card p-6 shadow-card">
                  <div className="text-sm font-medium">Flight details</div>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Click any flight card to extract the full flight information here.
                  </p>
                </div>
              )}
            </aside>
          </div>
        </div>
      </div>

      <SiteFooter />
    </div>
  );
}

function FlightCard({
  flight,
  onSelect,
  onActivate,
  isSelected,
}: {
  flight: Flight;
  onSelect: (f: Flight, c: "ECONOMY" | "BUSINESS" | "FIRST") => void;
  onActivate: () => void;
  isSelected: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onActivate}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onActivate();
        }
      }}
      className={`rounded-2xl border bg-card shadow-card overflow-hidden transition-all cursor-pointer ${isSelected ? "border-accent ring-2 ring-accent/20" : "border-border hover:border-accent/60"}`}
    >
      <div className="p-5 grid md:grid-cols-[1fr_auto] gap-6 items-center">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-3 min-w-35">
            <div className="w-10 h-10 rounded-xl grid place-items-center text-white font-display font-bold text-sm" style={{ background: flight.airline.logoColor }}>
              {flight.airline.code}
            </div>
            <div>
              <div className="font-medium text-sm">{flight.airline.name}</div>
              <div className="text-xs text-muted-foreground">{flight.flightNumber} · {flight.aircraft}</div>
            </div>
          </div>

          <div className="flex items-center gap-4 flex-1">
            <div className="text-right">
              <div className="font-display font-bold text-2xl">{formatTime(flight.departure)}</div>
              <div className="text-xs text-muted-foreground">{flight.origin.iata}</div>
            </div>
            <div className="flex-1 flex flex-col items-center min-w-30">
              <div className="text-xs text-muted-foreground flex items-center gap-1"><Clock className="w-3 h-3" /> {formatDuration(flight.durationMinutes)}</div>
              <div className="w-full h-px bg-border my-2 relative">
                <Plane className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 text-accent rotate-90 fill-accent" />
              </div>
              <div className="text-xs text-muted-foreground">{flight.stops === 0 ? "Non-stop" : `${flight.stops} stop`}</div>
            </div>
            <div>
              <div className="font-display font-bold text-2xl">{formatTime(flight.arrival)}</div>
              <div className="text-xs text-muted-foreground">{flight.destination.iata}</div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="text-xs text-muted-foreground">Economy from</div>
            <div className="font-display font-bold text-2xl">{formatINR(flight.fares.economy)}</div>
          </div>
          <button
            onClick={(event) => {
              event.stopPropagation();
              setOpen(!open);
            }}
            className="px-5 py-3 rounded-xl bg-primary text-primary-foreground font-semibold hover:opacity-90 transition-opacity inline-flex items-center gap-2"
          >
            Select <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-border bg-muted/30 p-5 grid md:grid-cols-3 gap-3" onClick={(event) => event.stopPropagation()}>
          {(["ECONOMY", "BUSINESS", "FIRST"] as const).map((c) => {
            const price = c === "ECONOMY" ? flight.fares.economy : c === "BUSINESS" ? flight.fares.business : flight.fares.first;
            return (
              <button key={c} onClick={() => onSelect(flight, c)} className="text-left p-4 rounded-xl bg-card border border-border hover:border-accent hover:shadow-card transition-all">
                <div className="text-xs text-muted-foreground uppercase tracking-wider">{c}</div>
                <div className="font-display font-bold text-xl mt-1">{formatINR(price)}</div>
                <div className="text-xs text-accent-foreground/70 mt-1">Refundable · Free meal · Seat included</div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function FlightDetailsPanel({ flight, onClose }: { flight: Flight; onClose: () => void }) {
  const fareRows = [
    { label: "Economy", value: flight.fares.economy },
    { label: "Business", value: flight.fares.business },
    { label: "First", value: flight.fares.first },
  ];

  return (
    <div className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
      <div className="p-5 border-b border-border flex items-start justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Selected flight</div>
          <h3 className="mt-2 font-display font-bold text-2xl">{flight.flightNumber}</h3>
          <p className="text-sm text-muted-foreground">{flight.airline.name} · {flight.aircraft}</p>
        </div>
        <button onClick={onClose} className="text-sm text-muted-foreground hover:text-foreground transition-colors">Clear</button>
      </div>

      <div className="p-5 space-y-5">
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <div className="text-muted-foreground">Route</div>
            <div className="mt-1 font-medium">{flight.origin.iata} → {flight.destination.iata}</div>
            <div className="text-xs text-muted-foreground">{flight.origin.city} to {flight.destination.city}</div>
          </div>
          <div>
            <div className="text-muted-foreground">Status</div>
            <div className="mt-1 font-medium">{flight.status.replaceAll("_", " ")}</div>
            <div className="text-xs text-muted-foreground">{flight.stops === 0 ? "Non-stop" : `${flight.stops} stop`}</div>
          </div>
          <div>
            <div className="text-muted-foreground">Departure</div>
            <div className="mt-1 font-medium">{formatTime(flight.departure)}</div>
            <div className="text-xs text-muted-foreground">{formatDate(flight.departure)}</div>
          </div>
          <div>
            <div className="text-muted-foreground">Arrival</div>
            <div className="mt-1 font-medium">{formatTime(flight.arrival)}</div>
            <div className="text-xs text-muted-foreground">{formatDate(flight.arrival)}</div>
          </div>
          <div>
            <div className="text-muted-foreground">Duration</div>
            <div className="mt-1 font-medium">{formatDuration(flight.durationMinutes)}</div>
          </div>
          <div>
            <div className="text-muted-foreground">Seats</div>
            <div className="mt-1 font-medium">{flight.seatsAvailable} / {flight.totalSeats}</div>
          </div>
        </div>

        <div>
          <div className="text-sm font-medium mb-3">Fare breakdown</div>
          <div className="space-y-2">
            {fareRows.map((row) => (
              <div key={row.label} className="flex items-center justify-between rounded-xl border border-border bg-muted/30 px-4 py-3 text-sm">
                <span>{row.label}</span>
                <span className="font-semibold">{formatINR(row.value)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl bg-gradient-dusk text-white p-4">
          <div className="text-xs uppercase tracking-[0.2em] text-white/70">Full info extracted</div>
          <div className="mt-2 text-sm">
            Clicking a card now surfaces the full flight object in the frontend, ready for booking or inspection.
          </div>
        </div>
      </div>
    </div>
  );
}
