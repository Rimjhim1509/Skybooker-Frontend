import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { SiteHeader, SiteFooter } from "@/components/site-chrome";
import { api } from "@/lib/api";
import type { Seat } from "@/lib/types";
import { readFlow, writeFlow } from "@/lib/booking-store";
import { readAuth } from "@/lib/auth-store";
import { formatINR, formatTime } from "@/lib/format";

export const Route = createFileRoute("/seats")({
  head: () => ({ meta: [{ title: "Pick your seats — SkyBooker" }] }),
  component: SeatsPage,
});

function SeatsPage() {
  const navigate = useNavigate();
  const [flow, setFlow] = useState(readFlow());
  const auth = readAuth();
  const [seats, setSeats] = useState<Seat[] | null>(null);
  const [seatError, setSeatError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Seat[]>([]);

  useEffect(() => {
    const f = readFlow();
    setFlow(f);
    if (!f.flight) return;
    setSeatError(null);
    api.getSeatMap(f.flight.id)
      .then((data) => {
        if (data.length === 0) setSeatError("No seats found for this flight. Please contact support.");
        else setSeats(data);
      })
      .catch((err) => {
        setSeatError(err?.message || "Failed to load seat map.");
        setSeats([]);
      });
  }, []);

  if (auth?.role === "ADMIN" || auth?.role === "STAFF") {
    return (
      <div className="min-h-screen flex flex-col">
        <SiteHeader />
        <div className="flex-1 grid place-items-center text-center p-6">
          <div className="bg-destructive/10 text-destructive p-6 rounded-xl border border-destructive/20 max-w-md">
            <h2 className="text-xl font-bold mb-2">Access Restricted</h2>
            <p>Admin and Staff accounts cannot make passenger bookings.</p>
            <Link to="/staff" className="mt-4 inline-block px-4 py-2 rounded-lg bg-primary text-primary-foreground">Go to Dashboard</Link>
          </div>
        </div>
      </div>
    );
  }

  if (!flow.flight) {
    return (
      <div className="min-h-screen flex flex-col">
        <SiteHeader />
        <div className="flex-1 grid place-items-center text-center p-6">
          <div>
            <p className="text-muted-foreground mb-4">No flight selected.</p>
            <Link to="/" className="px-4 py-2 rounded-lg bg-primary text-primary-foreground">Search flights</Link>
          </div>
        </div>
      </div>
    );
  }

  const flight = flow.flight;
  const fareClass = flow.fareClass ?? "ECONOMY";
  const basePrice = fareClass === "ECONOMY" ? flight.fares.economy : fareClass === "BUSINESS" ? flight.fares.business : flight.fares.first;

  const toggle = (s: Seat) => {
    if (s.status === "BOOKED") return;
    if (s.seatClass !== fareClass) return;
    setSelected((cur) => cur.find((x) => x.id === s.id) ? cur.filter((x) => x.id !== s.id) : [...cur, s]);
  };

  const total = selected.reduce((sum, s) => sum + Math.round(basePrice * (s.priceMultiplier / (fareClass === "ECONOMY" ? 1 : fareClass === "BUSINESS" ? 2.6 : 4.2))), selected.length === 0 ? basePrice : 0);

  const proceed = () => {
    writeFlow({ selectedSeats: selected });
    navigate({ to: "/booking" });
  };

  const rows = seats ? Array.from(new Set(seats.map((s) => s.row))).sort((a, b) => a - b) : [];

  return (
    <div className="min-h-screen flex flex-col bg-muted/20">
      <SiteHeader />

      <div className="container mx-auto px-6 py-8">
        <Stepper current={2} />
        <h1 className="text-3xl font-display font-bold mt-6">Choose your seat</h1>
        <p className="text-muted-foreground mt-1">{flight.airline.name} {flight.flightNumber} · {formatTime(flight.departure)} → {formatTime(flight.arrival)} · <span className="capitalize">{fareClass.toLowerCase()}</span></p>
      </div>

      <div className="container mx-auto px-6 grid lg:grid-cols-[1fr_320px] gap-8 pb-12">
        {/* Seat map */}
        <div className="bg-card rounded-3xl border border-border shadow-card p-8">
          <Legend />
          {!seats && !seatError && <div className="h-96 grid place-items-center text-muted-foreground">Loading seat map…</div>}
          {seatError && (
            <div className="h-64 grid place-items-center">
              <div className="text-center p-6 rounded-2xl bg-destructive/10 border border-destructive/20 text-destructive">
                <p className="font-semibold">Could not load seats</p>
                <p className="text-sm mt-1 text-muted-foreground">{seatError}</p>
              </div>
            </div>
          )}
          {seats && (
            <div className="mt-6 max-w-md mx-auto">
              {/* Aircraft nose */}
              <div className="mx-auto w-32 h-16 border-2 border-border rounded-t-[100%] mb-4" />
              <div className="space-y-1.5">
                {rows.map((row) => {
                  const rowSeats = seats.filter((s) => s.row === row);
                  const sectionLabel = row === 1 ? "First" : row === 3 ? "Business" : row === 6 ? "Economy" : null;
                  return (
                    <div key={row}>
                      {sectionLabel && (
                        <div className="text-xs uppercase tracking-wider text-muted-foreground my-3 text-center font-semibold">— {sectionLabel} —</div>
                      )}
                      <div className="flex items-center gap-1.5 justify-center">
                        <span className="w-6 text-xs text-muted-foreground text-center">{row}</span>
                        {rowSeats.slice(0, 3).map((s) => (
                          <SeatBtn key={s.id} seat={s} selected={!!selected.find((x) => x.id === s.id)} active={s.seatClass === fareClass} onClick={() => toggle(s)} />
                        ))}
                        <span className="w-3" />
                        {rowSeats.slice(3, 6).map((s) => (
                          <SeatBtn key={s.id} seat={s} selected={!!selected.find((x) => x.id === s.id)} active={s.seatClass === fareClass} onClick={() => toggle(s)} />
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Summary */}
        <aside className="space-y-4">
          <div className="bg-card rounded-2xl border border-border shadow-card p-6 sticky top-20">
            <h3 className="font-display font-semibold text-lg">Selection</h3>
            <div className="mt-4 space-y-2 text-sm">
              {selected.length === 0 && <p className="text-muted-foreground">No seats selected. We'll auto-assign one for you.</p>}
              {selected.map((s) => (
                <div key={s.id} className="flex justify-between">
                  <span>Seat {s.id} <span className="text-xs text-muted-foreground">· {s.features.join(" · ").toLowerCase()}</span></span>
                  <span className="font-medium">{formatINR(Math.round(basePrice * (s.priceMultiplier / (fareClass === "ECONOMY" ? 1 : fareClass === "BUSINESS" ? 2.6 : 4.2))))}</span>
                </div>
              ))}
            </div>
            <div className="border-t border-border mt-4 pt-4 flex items-baseline justify-between">
              <span className="text-sm text-muted-foreground">Subtotal</span>
              <span className="font-display font-bold text-2xl">{formatINR(total)}</span>
            </div>
            <button onClick={proceed} className="mt-4 w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-amber text-primary font-semibold hover:scale-[1.01] transition-transform">
              Continue <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </aside>
      </div>

      <SiteFooter />
    </div>
  );
}

function SeatBtn({ seat, selected, active, onClick }: { seat: Seat; selected: boolean; active: boolean; onClick: () => void }) {
  const isBooked = seat.status === "BOOKED";
  const disabled = isBooked || !active;
  let bg = "bg-[var(--seat-available)] hover:ring-2 hover:ring-accent";
  if (isBooked) bg = "bg-[var(--seat-booked)] opacity-50 cursor-not-allowed";
  else if (!active) bg = "bg-muted opacity-40 cursor-not-allowed";
  if (selected) bg = "bg-[var(--seat-selected)] text-primary ring-2 ring-accent shadow-glow";
  if (seat.features.includes("EXTRA_LEGROOM") && !selected && !isBooked && active) bg = "bg-[var(--seat-premium)] hover:ring-2 hover:ring-accent";

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`w-8 h-8 rounded-md text-[10px] font-semibold transition-all ${bg}`}
      title={`${seat.id} · ${seat.features.join(", ")}`}
    >
      {seat.column}
    </button>
  );
}

function Legend() {
  const items = [
    { label: "Available", c: "bg-[var(--seat-available)]" },
    { label: "Selected", c: "bg-[var(--seat-selected)]" },
    { label: "Booked", c: "bg-[var(--seat-booked)] opacity-60" },
    { label: "Extra legroom", c: "bg-[var(--seat-premium)]" },
  ];
  return (
    <div className="flex flex-wrap gap-4 justify-center text-xs">
      {items.map((i) => (
        <div key={i.label} className="flex items-center gap-2"><span className={`w-4 h-4 rounded ${i.c}`} />{i.label}</div>
      ))}
    </div>
  );
}

export function Stepper({ current }: { current: number }) {
  const steps = ["Flight", "Seats", "Passengers", "Payment", "Done"];
  return (
    <div className="flex items-center gap-2 text-sm">
      {steps.map((s, i) => {
        const n = i + 1;
        const done = n < current;
        const active = n === current;
        return (
          <div key={s} className="flex items-center gap-2">
            <div className={`w-7 h-7 rounded-full grid place-items-center text-xs font-semibold ${active ? "bg-accent text-primary" : done ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>{n}</div>
            <span className={active ? "font-semibold" : "text-muted-foreground"}>{s}</span>
            {n < steps.length && <span className="w-8 h-px bg-border mx-1" />}
          </div>
        );
      })}
    </div>
  );
}
