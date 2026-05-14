import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight, User, Plus, Trash2 } from "lucide-react";
import { SiteHeader, SiteFooter } from "@/components/site-chrome";
import { readFlow, writeFlow } from "@/lib/booking-store";
import type { Passenger } from "@/lib/types";
import { readAuth } from "@/lib/auth-store";
import { Stepper } from "./seats";
import { formatINR } from "@/lib/format";

export const Route = createFileRoute("/booking")({
  head: () => ({ meta: [{ title: "Passenger details — SkyBooker" }] }),
  component: BookingPage,
});

const empty: Passenger = {
  title: "Mr", firstName: "", lastName: "", dob: "", gender: "M",
  passportNumber: "", nationality: "Indian", mealPreference: "VEG",
};

function BookingPage() {
  const navigate = useNavigate();
  const flow = readFlow();
  const auth = readAuth();
  const seatCount = Math.max(1, flow.selectedSeats?.length ?? 1);
  const [passengers, setPassengers] = useState<Passenger[]>(() =>
    flow.passengers && flow.passengers.length === seatCount ? flow.passengers : Array.from({ length: seatCount }, () => ({ ...empty }))
  );
  const [email, setEmail] = useState(flow.contactEmail ?? "");
  const [phone, setPhone] = useState(flow.contactPhone ?? "");
  const [baggage, setBaggage] = useState(flow.extraBaggageKg ?? 0);

  useEffect(() => {
    if (!flow.flight) navigate({ to: "/" });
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

  if (!flow.flight) return null;

  const update = (i: number, patch: Partial<Passenger>) =>
    setPassengers((cur) => cur.map((p, idx) => (idx === i ? { ...p, ...patch } : p)));

  const baseFare = flow.fareClass === "BUSINESS" ? flow.flight.fares.business : flow.fareClass === "FIRST" ? flow.flight.fares.first : flow.flight.fares.economy;
  const subtotal = baseFare * passengers.length;
  const taxes = Math.round(subtotal * 0.18);
  const baggageFee = baggage * 500;
  const total = subtotal + taxes + baggageFee;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    writeFlow({ passengers, contactEmail: email, contactPhone: phone, extraBaggageKg: baggage });
    navigate({ to: "/payment" });
  };

  return (
    <div className="min-h-screen flex flex-col bg-muted/20">
      <SiteHeader />
      <div className="container mx-auto px-6 py-8">
        <Stepper current={3} />
        <h1 className="text-3xl font-display font-bold mt-6">Passenger details</h1>
      </div>

      <form onSubmit={submit} className="container mx-auto px-6 grid lg:grid-cols-[1fr_340px] gap-8 pb-12">
        <div className="space-y-4">
          {passengers.map((p, i) => (
            <div key={i} className="bg-card rounded-2xl border border-border shadow-card p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-accent/20 grid place-items-center"><User className="w-4 h-4" /></div>
                  <h3 className="font-display font-semibold">Passenger {i + 1} {flow.selectedSeats?.[i] && <span className="text-sm text-muted-foreground font-normal">· Seat {flow.selectedSeats[i].id}</span>}</h3>
                </div>
                {passengers.length > 1 && (
                  <button type="button" onClick={() => setPassengers((c) => c.filter((_, idx) => idx !== i))} className="text-muted-foreground hover:text-destructive">
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="grid md:grid-cols-6 gap-3">
                <Input label="Title" className="md:col-span-1">
                  <select required value={p.title} onChange={(e) => update(i, { title: e.target.value as any })} className="form-input">
                    {["Mr", "Ms", "Mrs", "Mx"].map((t) => <option key={t}>{t}</option>)}
                  </select>
                </Input>
                <Input label="First name" className="md:col-span-2">
                  <input required maxLength={50} value={p.firstName} onChange={(e) => update(i, { firstName: e.target.value })} className="form-input" />
                </Input>
                <Input label="Last name" className="md:col-span-3">
                  <input required maxLength={50} value={p.lastName} onChange={(e) => update(i, { lastName: e.target.value })} className="form-input" />
                </Input>
                <Input label="Date of birth" className="md:col-span-2">
                  <input required type="date" value={p.dob} onChange={(e) => update(i, { dob: e.target.value })} className="form-input" />
                </Input>
                <Input label="Gender" className="md:col-span-1">
                  <select value={p.gender} onChange={(e) => update(i, { gender: e.target.value as any })} className="form-input">
                    <option value="M">M</option><option value="F">F</option><option value="O">O</option>
                  </select>
                </Input>
                <Input label="Nationality" className="md:col-span-3">
                  <input required value={p.nationality} onChange={(e) => update(i, { nationality: e.target.value })} className="form-input" />
                </Input>
                <Input label="Passport number" className="md:col-span-3">
                  <input required maxLength={20} value={p.passportNumber} onChange={(e) => update(i, { passportNumber: e.target.value.toUpperCase() })} className="form-input" />
                </Input>
                <Input label="Meal preference" className="md:col-span-3">
                  <select value={p.mealPreference} onChange={(e) => update(i, { mealPreference: e.target.value as any })} className="form-input">
                    <option value="VEG">Vegetarian</option>
                    <option value="NON_VEG">Non-Vegetarian</option>
                    <option value="JAIN">Jain</option>
                    <option value="VEGAN">Vegan</option>
                  </select>
                </Input>
              </div>
            </div>
          ))}

          <button type="button" onClick={() => setPassengers((c) => [...c, { ...empty }])} className="w-full p-4 rounded-2xl border-2 border-dashed border-border hover:border-accent text-muted-foreground hover:text-foreground transition-colors flex items-center justify-center gap-2">
            <Plus className="w-4 h-4" /> Add passenger
          </button>

          <div className="bg-card rounded-2xl border border-border shadow-card p-6">
            <h3 className="font-display font-semibold mb-4">Contact details</h3>
            <div className="grid md:grid-cols-2 gap-3">
              <Input label="Email">
                <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="form-input" />
              </Input>
              <Input label="Phone">
                <input required type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="form-input" />
              </Input>
            </div>
          </div>

          <div className="bg-card rounded-2xl border border-border shadow-card p-6">
            <h3 className="font-display font-semibold">Add-ons</h3>
            <p className="text-xs text-muted-foreground mb-4">Optional extras</p>
            <label className="flex items-center justify-between p-3 rounded-xl border border-border">
              <span>Extra baggage (per kg ₹500)</span>
              <select value={baggage} onChange={(e) => setBaggage(+e.target.value)} className="form-input w-24">
                {[0, 5, 10, 15, 20, 25, 30].map((n) => <option key={n} value={n}>{n} kg</option>)}
              </select>
            </label>
          </div>
        </div>

        <Summary base={baseFare} pax={passengers.length} subtotal={subtotal} taxes={taxes} baggageFee={baggageFee} total={total} />

        <style>{`.form-input{background:var(--color-muted);width:100%;padding:0.65rem 0.85rem;border-radius:0.6rem;font-size:0.9rem;border:1px solid transparent;outline:none;color:inherit;}
        .form-input:focus{border-color:var(--color-accent);background:var(--color-card);}`}</style>
      </form>

      <SiteFooter />
    </div>
  );
}

function Input({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`block ${className ?? ""}`}>
      <span className="text-xs font-medium text-muted-foreground block mb-1.5">{label}</span>
      {children}
    </label>
  );
}

function Summary({ base, pax, subtotal, taxes, baggageFee, total }: { base: number; pax: number; subtotal: number; taxes: number; baggageFee: number; total: number }) {
  return (
    <aside>
      <div className="bg-card rounded-2xl border border-border shadow-card p-6 sticky top-20">
        <h3 className="font-display font-semibold text-lg">Fare summary</h3>
        <div className="mt-4 space-y-2 text-sm">
          <Row label={`Base × ${pax}`} value={formatINR(subtotal)} />
          <Row label={`Taxes & fees`} value={formatINR(taxes)} />
          {baggageFee > 0 && <Row label="Baggage" value={formatINR(baggageFee)} />}
        </div>
        <div className="border-t border-border mt-4 pt-4 flex items-baseline justify-between">
          <span className="text-sm text-muted-foreground">Total</span>
          <span className="font-display font-bold text-2xl">{formatINR(total)}</span>
        </div>
        <button type="submit" className="mt-4 w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-amber text-primary font-semibold hover:scale-[1.01] transition-transform">
          Proceed to pay <ArrowRight className="w-4 h-4" />
        </button>
        <p className="text-xs text-muted-foreground mt-3 text-center">Seats held for 15 min</p>
      </div>
    </aside>
  );
}
function Row({ label, value }: { label: string; value: string }) {
  return <div className="flex justify-between"><span className="text-muted-foreground">{label}</span><span className="font-medium">{value}</span></div>;
}
