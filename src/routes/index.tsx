import { createFileRoute, useNavigate, redirect } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { ArrowRight, ArrowRightLeft, Calendar, MapPin, Search, Users, Shield, Zap, Globe2 } from "lucide-react";
import heroSky from "@/assets/hero-sky.jpg";
import { SiteHeader, SiteFooter } from "@/components/site-chrome";
import { TypewriterEffectSmooth } from "@/components/ui/typewriter-effect";
import { AIRPORTS } from "@/lib/mock-data";
import { readAuth } from "@/lib/auth-store";

export const Route = createFileRoute("/")({
  beforeLoad: () => {
    const auth = readAuth();
    if (auth?.role === "ADMIN" || auth?.role === "STAFF") {
      throw redirect({ to: "/staff" });
    }
  },
  head: () => ({
    meta: [
      { title: "SkyBooker — Find your next flight" },
      { name: "description", content: "Compare and book flights across 500+ airlines worldwide. Best fares, instant confirmation." },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const navigate = useNavigate();
  const today = new Date().toISOString().slice(0, 10);
  const [from, setFrom] = useState("DEL");
  const [to, setTo] = useState("BOM");
  const [date, setDate] = useState(today);
  const [passengers, setPassengers] = useState(1);
  const [tripType, setTripType] = useState<"oneway" | "round">("oneway");

  const swap = () => {
    setFrom(to);
    setTo(from);
  };

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate({
      to: "/flights",
      search: { from, to, date, passengers },
    });
  };

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />

      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0">
          <img src={heroSky} alt="" className="w-full h-full object-cover" width={1920} height={1280} />
          <div className="absolute inset-0 bg-gradient-to-b from-primary/70 via-primary/50 to-background" />
        </div>

        <div className="relative container mx-auto px-6 pt-20 pb-32 md:pt-32 md:pb-48">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur border border-white/20 text-white/90 text-xs font-medium mb-6">
              <Zap className="w-3 h-3 text-accent" /> Instant booking · 500+ airlines
            </span>
            <h1 className="sr-only">Search. Book. Fly. Effortlessly.</h1>
            <TypewriterEffectSmooth
              className="!my-4 justify-start"
              words={[
                { text: "Search." },
                { text: "Book." },
                { text: "Fly.", className: "text-accent" },
                { text: "Effortlessly.", className: "text-accent" },
              ]}
              cursorClassName="bg-accent"
            />
            <p className="mt-2 text-lg md:text-xl text-white/80 max-w-xl">
              Search across hundreds of airlines, pick the perfect seat, and get a confirmed PNR in under a minute.
            </p>
          </div>
        </div>

        {/* Search card overlapping */}
        <div className="relative container mx-auto px-6 -mt-24 md:-mt-32">
          <form
            onSubmit={onSearch}
            className="bg-card rounded-3xl shadow-elegant border border-border p-6 md:p-8"
          >
            <div className="flex gap-2 mb-6">
              {(["oneway", "round"] as const).map((t) => (
                <button
                  type="button"
                  key={t}
                  onClick={() => setTripType(t)}
                  className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                    tripType === t ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-muted/70"
                  }`}
                >
                  {t === "oneway" ? "One way" : "Round trip"}
                </button>
              ))}
            </div>

            <div className="grid md:grid-cols-[1fr_auto_1fr_1fr_auto] gap-3 items-end">
              <Field label="From" icon={<MapPin className="w-4 h-4" />}>
                <select value={from} onChange={(e) => setFrom(e.target.value)} className="search-input">
                  {AIRPORTS.map((a) => (
                    <option key={a.iata} value={a.iata}>{a.city} ({a.iata})</option>
                  ))}
                </select>
              </Field>

              <button type="button" onClick={swap} className="hidden md:grid place-items-center w-10 h-10 rounded-full border border-border hover:bg-muted transition-colors mb-1" aria-label="Swap">
                <ArrowRightLeft className="w-4 h-4" />
              </button>

              <Field label="To" icon={<MapPin className="w-4 h-4" />}>
                <select value={to} onChange={(e) => setTo(e.target.value)} className="search-input">
                  {AIRPORTS.map((a) => (
                    <option key={a.iata} value={a.iata}>{a.city} ({a.iata})</option>
                  ))}
                </select>
              </Field>

              <Field label="Departure" icon={<Calendar className="w-4 h-4" />}>
                <input type="date" value={date} min={today} onChange={(e) => setDate(e.target.value)} className="search-input" />
              </Field>

              <Field label="Passengers" icon={<Users className="w-4 h-4" />}>
                <select value={passengers} onChange={(e) => setPassengers(+e.target.value)} className="search-input">
                  {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n} {n === 1 ? "Adult" : "Adults"}</option>)}
                </select>
              </Field>
            </div>

            <button type="submit" className="mt-6 w-full md:w-auto md:ml-auto md:flex inline-flex items-center justify-center gap-2 px-8 py-4 rounded-2xl bg-gradient-amber text-primary font-semibold shadow-glow hover:scale-[1.02] active:scale-[0.99] transition-transform">
              <Search className="w-5 h-5" /> Search flights <ArrowRight className="w-5 h-5" />
            </button>
          </form>
        </div>
      </section>

      {/* Why us */}
      <section className="container mx-auto px-6 py-24">
        <h2 className="text-3xl md:text-4xl font-display font-bold text-balance max-w-2xl">
          Built for travellers who don't tolerate friction.
        </h2>
        <div className="mt-12 grid md:grid-cols-3 gap-6">
          {[
            { icon: Shield, title: "Secure payments", body: "PCI-DSS compliant. UPI, cards, wallets, and net banking — all with one tap." },
            { icon: Zap, title: "Instant PNR", body: "Confirmation in seconds. Your e-ticket and boarding pass land in your inbox before you close the tab." },
            { icon: Globe2, title: "500+ airlines", body: "From Air India to Emirates — compare every carrier, every fare class, side by side." },
          ].map((f) => (
            <div key={f.title} className="p-6 rounded-2xl border border-border bg-card shadow-card hover:shadow-elegant transition-shadow">
              <div className="w-11 h-11 rounded-xl bg-accent/15 grid place-items-center mb-4">
                <f.icon className="w-5 h-5 text-accent-foreground" />
              </div>
              <h3 className="font-display font-semibold text-lg">{f.title}</h3>
              <p className="mt-2 text-muted-foreground">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Popular routes */}
      <section className="container mx-auto px-6 pb-24">
        <h2 className="text-2xl md:text-3xl font-display font-bold mb-8">Popular routes</h2>
        <div className="grid md:grid-cols-3 gap-4">
          {[
            { from: "DEL", to: "BOM", price: 4299 },
            { from: "BLR", to: "GOI", price: 3499 },
            { from: "BOM", to: "DXB", price: 12499 },
            { from: "DEL", to: "SIN", price: 18999 },
            { from: "MAA", to: "HYD", price: 2899 },
            { from: "BOM", to: "LHR", price: 42999 },
          ].map((r) => {
            const a = AIRPORTS.find((x) => x.iata === r.from)!;
            const b = AIRPORTS.find((x) => x.iata === r.to)!;
            return (
              <button
                key={r.from + r.to}
                onClick={() => navigate({ to: "/flights", search: { from: r.from, to: r.to, date: today, passengers: 1 } })}
                className="text-left p-5 rounded-2xl border border-border bg-card hover:border-accent hover:shadow-card transition-all group"
              >
                <div className="flex items-center justify-between text-sm text-muted-foreground mb-2">
                  <span>{a.city}</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  <span>{b.city}</span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="font-display font-bold text-2xl">₹{r.price.toLocaleString("en-IN")}</span>
                  <span className="text-xs text-muted-foreground">starting</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}

function Field({ label, icon, children }: { label: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground mb-1.5">{icon}{label}</span>
      <div className="bg-muted/50 rounded-xl border border-border focus-within:border-accent transition-colors">
        {children}
      </div>
      <style>{`.search-input{background:transparent;width:100%;padding:0.75rem 1rem;font-size:0.95rem;font-weight:500;border:0;outline:none;color:inherit;appearance:none;}`}</style>
    </label>
  );
}
