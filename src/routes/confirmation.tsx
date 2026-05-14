import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CheckCircle2, Download, Mail, Plane, Calendar, Copy } from "lucide-react";
import { SiteHeader, SiteFooter } from "@/components/site-chrome";
import { readFlow, clearFlow, type BookingFlow } from "@/lib/booking-store";
import { formatDate, formatTime, formatDuration, formatINR } from "@/lib/format";
import { Stepper } from "./seats";

export const Route = createFileRoute("/confirmation")({
  head: () => ({ meta: [{ title: "Booking confirmed — SkyBooker" }] }),
  component: ConfirmationPage,
});

function ConfirmationPage() {
  const [flow, setFlow] = useState<BookingFlow | null>(null);

  useEffect(() => {
    setFlow(readFlow());
    // Don't auto-clear — let user view the page
  }, []);

  if (!flow?.flight || !flow.pnr) {
    return (
      <div className="min-h-screen grid place-items-center">
        <Link to="/" className="px-4 py-2 rounded-lg bg-primary text-primary-foreground">Go home</Link>
      </div>
    );
  }

  const flight = flow.flight;
  const baseFare = flow.fareClass === "BUSINESS" ? flight.fares.business : flow.fareClass === "FIRST" ? flight.fares.first : flight.fares.economy;
  const total = baseFare * (flow.passengers?.length ?? 1) + Math.round(baseFare * (flow.passengers?.length ?? 1) * 0.18) + (flow.extraBaggageKg ?? 0) * 500;

  return (
    <div className="min-h-screen flex flex-col bg-muted/20">
      <SiteHeader />
      <div className="container mx-auto px-6 py-8">
        <Stepper current={5} />
      </div>

      <div className="container mx-auto px-6 max-w-3xl pb-12">
        <div className="text-center mb-8">
          <div className="w-20 h-20 rounded-full bg-success/15 grid place-items-center mx-auto mb-4">
            <CheckCircle2 className="w-10 h-10 text-success" strokeWidth={2} />
          </div>
          <h1 className="text-4xl font-display font-bold">Booking confirmed!</h1>
          <p className="text-muted-foreground mt-2">An e-ticket has been sent to {flow.contactEmail}.</p>
        </div>

        {/* Boarding pass */}
        <div className="bg-card rounded-3xl border border-border shadow-elegant overflow-hidden">
          <div className="bg-gradient-dusk text-white p-6 flex items-center justify-between">
            <div>
              <div className="text-xs uppercase tracking-widest text-white/60">PNR</div>
              <div className="font-display font-bold text-3xl tracking-[0.3em]">{flow.pnr}</div>
            </div>
            <button onClick={() => navigator.clipboard.writeText(flow.pnr!)} className="text-white/80 hover:text-white p-2" aria-label="Copy PNR">
              <Copy className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6 grid md:grid-cols-[1fr_auto_1fr] items-center gap-6 border-b border-dashed border-border">
            <div>
              <div className="text-xs text-muted-foreground">{flight.origin.city}</div>
              <div className="font-display font-bold text-4xl">{flight.origin.iata}</div>
              <div className="text-sm mt-1">{formatTime(flight.departure)} · {formatDate(flight.departure)}</div>
            </div>
            <div className="flex flex-col items-center gap-1 text-center">
              <Plane className="w-6 h-6 text-accent rotate-90" />
              <div className="text-xs text-muted-foreground">{formatDuration(flight.durationMinutes)}</div>
              <div className="text-xs text-muted-foreground">{flight.stops === 0 ? "Non-stop" : `${flight.stops} stop`}</div>
            </div>
            <div className="text-right">
              <div className="text-xs text-muted-foreground">{flight.destination.city}</div>
              <div className="font-display font-bold text-4xl">{flight.destination.iata}</div>
              <div className="text-sm mt-1">{formatTime(flight.arrival)} · {formatDate(flight.arrival)}</div>
            </div>
          </div>

          <div className="p-6 grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <Stat label="Airline" value={`${flight.airline.name}`} />
            <Stat label="Flight" value={flight.flightNumber} />
            <Stat label="Class" value={(flow.fareClass ?? "ECONOMY").toLowerCase()} className="capitalize" />
            <Stat label="Aircraft" value={flight.aircraft} />
          </div>

          <div className="px-6 pb-6">
            <h3 className="font-display font-semibold mb-3">Passengers</h3>
            <div className="rounded-xl border border-border overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-muted text-muted-foreground">
                  <tr><th className="text-left p-3 font-medium">Name</th><th className="text-left p-3 font-medium">Seat</th><th className="text-left p-3 font-medium">Meal</th></tr>
                </thead>
                <tbody>
                  {flow.passengers?.map((p, i) => (
                    <tr key={i} className="border-t border-border">
                      <td className="p-3">{p.title}. {p.firstName} {p.lastName}</td>
                      <td className="p-3 font-mono">{flow.selectedSeats?.[i]?.id ?? "Auto"}</td>
                      <td className="p-3">{p.mealPreference.replace("_", "-")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="px-6 pb-6 flex items-center justify-between border-t border-border pt-4">
            <span className="text-sm text-muted-foreground">Amount paid</span>
            <span className="font-display font-bold text-2xl">{formatINR(total)}</span>
          </div>
        </div>

        <div className="mt-6 grid sm:grid-cols-3 gap-3">
          <button className="px-4 py-3 rounded-xl border border-border bg-card hover:bg-muted inline-flex items-center justify-center gap-2 text-sm font-medium">
            <Download className="w-4 h-4" /> Download e-ticket
          </button>
          <button className="px-4 py-3 rounded-xl border border-border bg-card hover:bg-muted inline-flex items-center justify-center gap-2 text-sm font-medium">
            <Mail className="w-4 h-4" /> Email me
          </button>
          <button className="px-4 py-3 rounded-xl border border-border bg-card hover:bg-muted inline-flex items-center justify-center gap-2 text-sm font-medium">
            <Calendar className="w-4 h-4" /> Add to calendar
          </button>
        </div>

        <div className="text-center mt-6">
          <Link to="/" onClick={() => clearFlow()} className="text-sm text-muted-foreground hover:text-foreground underline underline-offset-4">Book another flight</Link>
        </div>
      </div>

      <SiteFooter />
    </div>
  );
}

function Stat({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className={`font-medium mt-1 ${className ?? ""}`}>{value}</div>
    </div>
  );
}
