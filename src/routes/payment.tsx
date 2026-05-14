import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, useRef } from "react";
import {
  CreditCard, Smartphone, Building2, Wallet,
  Lock, CheckCircle2, ArrowRight, Eye, EyeOff, Loader2
} from "lucide-react";
import { SiteHeader, SiteFooter } from "@/components/site-chrome";
import { readFlow, writeFlow } from "@/lib/booking-store";
import { Stepper } from "./seats";
import { formatINR } from "@/lib/format";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { readAuth } from "@/lib/auth-store";

export const Route = createFileRoute("/payment")({
  head: () => ({ meta: [{ title: "Payment — SkyBooker" }] }),
  component: PaymentPage,
});

type Method = "card" | "upi" | "netbank" | "wallet";



function luhnCheck(num: string) {
  const digits = num.replace(/\D/g, "").split("").reverse().map(Number);
  const sum = digits.reduce((acc, d, i) => {
    if (i % 2 === 1) { d *= 2; if (d > 9) d -= 9; }
    return acc + d;
  }, 0);
  return sum % 10 === 0;
}

function formatCardNumber(val: string) {
  return val.replace(/\D/g, "").slice(0, 16).replace(/(.{4})/g, "$1 ").trim();
}

function formatExpiry(val: string) {
  const digits = val.replace(/\D/g, "").slice(0, 4);
  if (digits.length >= 3) return digits.slice(0, 2) + "/" + digits.slice(2);
  return digits;
}


function PaymentPage() {
  const navigate = useNavigate();
  const flow = readFlow();
  const auth = readAuth();
  const [method, setMethod] = useState<Method>("card");
  const [bookingId, setBookingId] = useState<number | null>(null);
  const [processing, setProcessing] = useState(false);
  const [success, setSuccess] = useState(false);
  const initializing = useRef(false);

  useEffect(() => {
    if (!flow.flight || !flow.passengers) {
      navigate({ to: "/" });
      return;
    }
    const initBooking = async () => {
      if (bookingId || initializing.current) return;
      initializing.current = true;
      try {
        const res = await api.createBooking({
          flightId: Number(flow.flight?.id),
          userId: auth?.userId,
          passengerDetails: flow.passengers,
          fareClass: flow.fareClass,
          extraBaggageKg: flow.extraBaggageKg,
        });
        setBookingId(res.bookingId ?? res.id ?? null);
      } catch (err: any) {
        toast.error("Failed to initialize booking: " + err.message);
        initializing.current = false;
      }
    };
    initBooking();
  }, [bookingId]);

  if (!flow.flight || !flow.passengers) return null;

  const baseFare = flow.fareClass === "BUSINESS"
    ? flow.flight.fares.business
    : flow.fareClass === "FIRST"
      ? flow.flight.fares.first
      : flow.flight.fares.economy;

  const subtotal = baseFare * flow.passengers.length;
  const taxes = Math.round(subtotal * 0.18);
  const baggageFee = (flow.extraBaggageKg ?? 0) * 500;
  const total = subtotal + taxes + baggageFee;

  const finalize = async (methodName: Method) => {
    if (!bookingId) { toast.error("Booking not initialized yet. Please wait."); return; }
    setProcessing(true);
    try {
      await api.simulatePayment(bookingId, total, methodName);
      setSuccess(true);
      toast.success("Payment confirmed! 🎉");
      writeFlow({ pnr: "CONFIRMED" });
      setTimeout(() => navigate({ to: "/confirmation" }), 1500);
    } catch (err: any) {
      toast.error(err.message || "Payment failed. Please try again.");
    } finally {
      setProcessing(false);
    }
  };

  const methods: { id: Method; icon: any; label: string; sub: string }[] = [
    { id: "card", icon: CreditCard, label: "Credit / Debit Card", sub: "Visa, Mastercard, Rupay, Amex" },
    { id: "upi", icon: Smartphone, label: "UPI", sub: "GPay, PhonePe, Paytm" },
    { id: "netbank", icon: Building2, label: "Net Banking", sub: "All major banks" },
    { id: "wallet", icon: Wallet, label: "SkyBooker Wallet", sub: "Balance: ₹5,000" },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-muted/20 font-sans">
      <SiteHeader />

      <div className="container mx-auto px-6 py-8">
        <Stepper current={4} />
        <h1 className="text-3xl font-display font-bold mt-6">Secure Payment</h1>
        <p className="text-muted-foreground mt-1 inline-flex items-center gap-1.5 text-sm">
          <Lock className="w-3.5 h-3.5 text-green-500" /> 256-bit encrypted · PCI-DSS compliant
        </p>
      </div>

      <div className="container mx-auto px-6 grid lg:grid-cols-[1fr_380px] gap-8 pb-12">
        <div className="space-y-4">

          {/* Method Selector */}
          <div className="bg-card rounded-3xl border border-border/50 shadow-sm p-8">
            <h3 className="font-display font-semibold text-lg mb-6">Payment Method</h3>
            <div className="grid md:grid-cols-2 gap-4">
              {methods.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMethod(m.id)}
                  className={`p-5 rounded-2xl border text-left transition-all flex items-center gap-4 ${method === m.id
                      ? "border-[#013565] bg-[#013565]/5 ring-2 ring-[#013565]/20"
                      : "border-border hover:bg-muted"
                    }`}
                >
                  <div className={`w-12 h-12 rounded-xl grid place-items-center transition-colors ${method === m.id ? "bg-[#013565] text-white" : "bg-muted text-muted-foreground"
                    }`}>
                    <m.icon className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="font-bold text-sm">{m.label}</div>
                    <div className="text-[11px] text-muted-foreground font-medium">{m.sub}</div>
                  </div>
                  {method === m.id && <CheckCircle2 className="ml-auto w-5 h-5 text-[#013565]" />}
                </button>
              ))}
            </div>
          </div>

          {/* Payment Form */}
          <div className="bg-card rounded-3xl border border-border/50 shadow-sm p-8">
            {success ? (
              <div className="flex flex-col items-center justify-center py-12 gap-4 animate-in fade-in zoom-in-95 duration-500">
                <div className="w-20 h-20 rounded-full bg-green-100 grid place-items-center">
                  <CheckCircle2 className="w-10 h-10 text-green-500" />
                </div>
                <h3 className="text-2xl font-display font-bold text-green-600">Payment Successful!</h3>
                <p className="text-muted-foreground text-center">Redirecting to your booking confirmation...</p>
              </div>
            ) : method === "card" ? (
              <CardForm total={total} onPay={() => finalize("card")} processing={processing} />
            ) : method === "upi" ? (
              <UpiForm total={total} onPay={() => finalize("upi")} processing={processing} />
            ) : method === "netbank" ? (
              <NetbankForm total={total} onPay={() => finalize("netbank")} processing={processing} />
            ) : (
              <WalletForm total={total} onPay={() => finalize("wallet")} processing={processing} />
            )}
          </div>
        </div>

        {/* Summary Sidebar */}
        <aside>
          <div className="bg-card rounded-3xl border border-border/50 shadow-sm p-8 sticky top-24">
            <h3 className="font-display font-semibold text-xl mb-6">Payment Summary</h3>

            {/* Flight Info */}
            <div className="mb-6 p-4 rounded-2xl bg-[#013565]/5 border border-[#013565]/10">
              <div className="text-sm font-bold text-[#013565] mb-1">
                {flow.flight.origin.iata} → {flow.flight.destination.iata}
              </div>
              <div className="text-xs text-muted-foreground">
                {flow.flight.flightNumber} · {flow.fareClass ?? "ECONOMY"} · {flow.passengers.length} pax
              </div>
            </div>

            <div className="space-y-3 mb-6">
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground font-medium">Base fare ({flow.passengers.length} pax)</span>
                <span className="font-semibold">{formatINR(subtotal)}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground font-medium">Taxes & surcharges (18%)</span>
                <span className="font-semibold">{formatINR(taxes)}</span>
              </div>
              {baggageFee > 0 && (
                <div className="flex justify-between items-center text-sm">
                  <span className="text-muted-foreground font-medium">Extra baggage</span>
                  <span className="font-semibold text-amber-600">+{formatINR(baggageFee)}</span>
                </div>
              )}
            </div>

            <div className="h-px bg-border/50 w-full mb-5" />

            <div className="flex items-baseline justify-between mb-2">
              <span className="text-sm text-muted-foreground font-bold uppercase tracking-wider">Total</span>
              <span className="font-display font-black text-4xl text-foreground">{formatINR(total)}</span>
            </div>
            <p className="text-[10px] text-center text-muted-foreground font-medium mb-6">Inclusive of all taxes & fees</p>

            <div className="flex items-start gap-3 text-xs text-muted-foreground bg-muted/30 p-3 rounded-xl border border-border/30">
              <Lock className="w-4 h-4 text-green-500 shrink-0 mt-0.5" />
              <p>Your payment is processed securely. We never store card details on our servers.</p>
            </div>
          </div>
        </aside>
      </div>

      <SiteFooter />
    </div>
  );
}

// ── Card Form ─────────────────────────────────────────────────────────────────

function CardForm({ total, onPay, processing }: { total: number; onPay: () => void; processing: boolean }) {
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [name, setName] = useState("");
  const [showCvv, setShowCvv] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const e: Record<string, string> = {};
    const rawCard = cardNumber.replace(/\s/g, "");
    if (rawCard.length < 16 || !luhnCheck(rawCard)) e.card = "Invalid card number";
    if (!name.trim()) e.name = "Name is required";
    const [mm, yy] = expiry.split("/");
    const now = new Date();
    if (!mm || !yy || parseInt(mm) > 12 || (parseInt("20" + yy) < now.getFullYear()) || (parseInt("20" + yy) === now.getFullYear() && parseInt(mm) < now.getMonth() + 1)) {
      e.expiry = "Invalid or expired date";
    }
    if (cvv.length < 3) e.cvv = "Invalid CVV";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); if (validate()) onPay(); };

  return (
    <form onSubmit={handleSubmit} className="space-y-5 animate-in fade-in slide-in-from-bottom-2 duration-400">
      <h3 className="font-display font-semibold text-lg">Card Details</h3>

      {/* Card preview strip */}
      <div className="relative h-14 bg-gradient-to-r from-[#013565] to-[#0a4d8c] rounded-2xl flex items-center px-5 gap-3 shadow-lg overflow-hidden">
        <CreditCard className="w-6 h-6 text-white/60" />
        <span className="text-white font-mono tracking-[0.2em] text-sm">
          {cardNumber || "•••• •••• •••• ••••"}
        </span>
        <span className="ml-auto text-white/70 font-mono text-xs">{expiry || "MM/YY"}</span>
      </div>

      <div className="space-y-4">
        <FieldWrapper label="Name on Card" error={errors.name}>
          <input className="form-input" placeholder="Rahul Sharma" value={name} onChange={e => setName(e.target.value)} />
        </FieldWrapper>

        <FieldWrapper label="Card Number" error={errors.card}>
          <input
            className="form-input font-mono tracking-widest"
            placeholder="1234 5678 9012 3456"
            value={cardNumber}
            onChange={e => setCardNumber(formatCardNumber(e.target.value))}
            maxLength={19}
            inputMode="numeric"
          />
        </FieldWrapper>

        <div className="grid grid-cols-2 gap-4">
          <FieldWrapper label="Expiry (MM/YY)" error={errors.expiry}>
            <input className="form-input" placeholder="08/27" value={expiry} onChange={e => setExpiry(formatExpiry(e.target.value))} maxLength={5} inputMode="numeric" />
          </FieldWrapper>
          <FieldWrapper label="CVV" error={errors.cvv}>
            <div className="relative">
              <input
                className="form-input pr-10"
                placeholder="•••"
                type={showCvv ? "text" : "password"}
                value={cvv}
                onChange={e => setCvv(e.target.value.replace(/\D/g, "").slice(0, 4))}
                maxLength={4}
                inputMode="numeric"
              />
              <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" onClick={() => setShowCvv(!showCvv)}>
                {showCvv ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </FieldWrapper>
        </div>
      </div>

      <PayButton label={`Pay ${formatINR(total)} Securely`} processing={processing} />
    </form>
  );
}

// ── UPI Form ─────────────────────────────────────────────────────────────────

function UpiForm({ total, onPay, processing }: { total: number; onPay: () => void; processing: boolean }) {
  const [upiId, setUpiId] = useState("");
  const [error, setError] = useState("");

  const validate = () => {
    if (!upiId.includes("@") || upiId.length < 5) { setError("Enter a valid UPI ID (e.g. name@upi)"); return false; }
    setError("");
    return true;
  };

  const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); if (validate()) onPay(); };

  const apps = [
    { name: "GPay", color: "#4285F4" },
    { name: "PhonePe", color: "#5F259F" },
    { name: "Paytm", color: "#00BAF2" },
    { name: "BHIM", color: "#FF6B00" },
  ];

  return (
    <form onSubmit={handleSubmit} className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-400">
      <h3 className="font-display font-semibold text-lg">Pay via UPI</h3>

      {/* Quick app buttons */}
      <div className="grid grid-cols-4 gap-3">
        {apps.map(app => (
          <button
            key={app.name}
            type="button"
            onClick={() => setUpiId(prev => prev.includes("@") ? prev : `user@${app.name.toLowerCase()}`)}
            className="flex flex-col items-center gap-2 p-3 rounded-2xl border border-border hover:bg-muted transition-colors"
          >
            <div className="w-10 h-10 rounded-xl grid place-items-center text-white text-xs font-bold" style={{ backgroundColor: app.color }}>
              {app.name[0]}
            </div>
            <span className="text-[10px] font-medium text-muted-foreground">{app.name}</span>
          </button>
        ))}
      </div>

      <div className="text-center text-xs text-muted-foreground">— or enter UPI ID manually —</div>

      <FieldWrapper label="UPI ID / VPA" error={error}>
        <input
          className="form-input"
          placeholder="yourname@upi"
          value={upiId}
          onChange={e => setUpiId(e.target.value.toLowerCase())}
        />
      </FieldWrapper>

      <PayButton label={`Pay ${formatINR(total)} via UPI`} processing={processing} />
    </form>
  );
}

// ── Net Banking Form ───────────────────────────────────────────────────────────

function NetbankForm({ total, onPay, processing }: { total: number; onPay: () => void; processing: boolean }) {
  const [bank, setBank] = useState("");
  const [error, setError] = useState("");

  const banks = [
    "HDFC Bank", "ICICI Bank", "State Bank of India", "Axis Bank",
    "Kotak Mahindra", "Yes Bank", "Punjab National Bank", "Bank of Baroda",
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bank) { setError("Please select a bank"); return; }
    setError(""); onPay();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-400">
      <h3 className="font-display font-semibold text-lg">Net Banking</h3>

      <div className="grid grid-cols-2 gap-3">
        {banks.map(b => (
          <button
            key={b}
            type="button"
            onClick={() => { setBank(b); setError(""); }}
            className={`p-4 rounded-2xl border text-left text-sm font-medium transition-all ${bank === b
                ? "border-[#013565] bg-[#013565]/5 text-[#013565] ring-1 ring-[#013565]/20"
                : "border-border hover:bg-muted text-muted-foreground"
              }`}
          >
            {b}
          </button>
        ))}
      </div>

      {error && <p className="text-destructive text-xs font-medium">{error}</p>}

      <PayButton label={`Pay ${formatINR(total)} via ${bank || "Net Banking"}`} processing={processing} />
    </form>
  );
}

// ── Wallet Form ──────────────────────────────────────────────────────────────

function WalletForm({ total, onPay, processing }: { total: number; onPay: () => void; processing: boolean }) {
  const balance = 5000;
  const canPay = balance >= total;

  const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); if (canPay) onPay(); };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-400">
      <h3 className="font-display font-semibold text-lg">SkyBooker Wallet</h3>

      <div className="bg-gradient-to-br from-[#013565] to-[#0a4d8c] rounded-2xl p-6 text-white shadow-lg">
        <p className="text-sm text-white/70 mb-1">Available Balance</p>
        <p className="text-4xl font-display font-black">{formatINR(balance)}</p>
      </div>

      {canPay ? (
        <div className="p-4 rounded-2xl bg-green-50 border border-green-200 text-green-700 text-sm font-medium flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5" />
          Sufficient balance. You can proceed with this payment.
        </div>
      ) : (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm">
          <p className="font-bold">Insufficient Balance</p>
          <p className="text-xs mt-1">You need {formatINR(total - balance)} more. Please top up or choose another method.</p>
        </div>
      )}

      <PayButton label={`Pay ${formatINR(total)} from Wallet`} processing={processing} disabled={!canPay} />
    </form>
  );
}

// ── Shared components ────────────────────────────────────────────────────────

function FieldWrapper({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide ml-1">{label}</label>
      {children}
      {error && <p className="text-destructive text-xs font-medium ml-1">{error}</p>}
    </div>
  );
}

function PayButton({ label, processing, disabled = false }: { label: string; processing: boolean; disabled?: boolean }) {
  return (
    <button
      type="submit"
      disabled={processing || disabled}
      className="w-full h-14 bg-[#013565] text-white font-bold text-base rounded-2xl flex items-center justify-center gap-2 hover:bg-[#012a52] active:scale-[0.99] transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
    >
      {processing ? (
        <>
          <Loader2 className="w-5 h-5 animate-spin" />
          Processing...
        </>
      ) : (
        <>
          <Lock className="w-4 h-4" />
          {label}
          <ArrowRight className="w-4 h-4 ml-1" />
        </>
      )}
    </button>
  );
}

// Inline CSS
const style = `
.form-input {
  background: var(--color-muted);
  width: 100%;
  padding: 0.75rem 1rem;
  border-radius: 0.875rem;
  font-size: 0.95rem;
  border: 2px solid transparent;
  outline: none;
  color: inherit;
  transition: all 0.2s;
}
.form-input:focus {
  border-color: #013565;
  background: var(--color-card);
  box-shadow: 0 0 0 4px rgba(1, 53, 101, 0.12);
}
`;

// Inject styles once
if (typeof document !== "undefined" && !document.getElementById("payment-styles")) {
  const el = document.createElement("style");
  el.id = "payment-styles";
  el.textContent = style;
  document.head.appendChild(el);
}
