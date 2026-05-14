import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Mail, Lock, ArrowRight, CheckCircle2 } from "lucide-react";
import heroSky from "@/assets/hero-sky.jpg";
import logoIcon from "@/assets/logo-icon.png";
import { api } from "@/lib/api";
import { writeAuth } from "@/lib/auth-store";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: "Log in — SkyBooker" }] }),
  component: LoginPage,
});

function LoginPage() {
  return <AuthShell mode="login" />;
}

export function AuthShell({ mode }: { mode: "login" | "signup" }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [nationality, setNationality] = useState("India");
  const [role, setRole] = useState<"STAFF" | "ADMIN" | "PASSENGER">("PASSENGER");
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleGoogleLogin = () => {
    // IMPORTANT: OAuth must go through API Gateway (port 8089) for proper routing
    const authServiceUrl = "http://localhost:8089";
    window.location.href = `${authServiceUrl}/api/oauth2/authorization/google`;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setStatus(null);

    const credentials = { email, password };
    console.log("Attempting login with:", credentials.email);

    try {
      if (mode === "login") {
        const session = await api.login(credentials);
        writeAuth(session);
        if (session.role === "ADMIN") {
          window.location.href = "/admin";
        } else if (session.role === "STAFF") {
          window.location.href = "/staff";
        } else {
          window.location.href = "/profile";
        }
        return;
      }

      await api.signup({
        name,
        email,
        password,
        phone,
        nationality,
        role,
      });
      setStatus("Account created. You can log in now.");
      window.location.href = "/login";
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 font-sans bg-background">
      <div className="relative hidden lg:block overflow-hidden">
        <img src={heroSky} alt="" className="absolute inset-0 w-full h-full object-cover scale-105 hover:scale-100 transition-transform duration-[10s]" />
        <div className="absolute inset-0 bg-gradient-to-br from-primary/90 via-primary/60 to-transparent" />
        <div className="relative h-full flex flex-col justify-between p-16 text-white">
          <Link to="/" className="flex items-center gap-3.5 group">
            <div className="w-11 h-11 rounded-full overflow-hidden border-2 border-white/20 bg-white shadow-glow group-hover:scale-110 transition-transform p-1.5">
              <img src={logoIcon} alt="" className="w-full h-full object-cover" />
            </div>
            <span className="font-display font-bold text-2xl tracking-tight">SkyBooker</span>
          </Link>
          <div className="animate-in fade-in slide-in-from-bottom-10 duration-1000">
            <Badge className="mb-6 bg-white/10 text-white border-white/20 hover:bg-white/20 transition-colors backdrop-blur-md px-4 py-1.5 rounded-full text-xs font-semibold uppercase tracking-widest">Premium Travel</Badge>
            <h2 className="font-display font-bold text-6xl text-balance leading-[1.1] mb-6">
              The sky is not the limit,<br /><span className="text-accent italic">it's just the view.</span>
            </h2>
            <p className="text-white/70 text-lg max-w-lg leading-relaxed font-medium">Join 2 million travellers who book smarter — with instant confirmations, lifetime PNR access, and zero hidden fees.</p>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center p-8 md:p-16 lg:p-24 bg-card/50 backdrop-blur-3xl relative">
        <div className="absolute top-12 left-12 lg:hidden">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full overflow-hidden border border-border bg-white p-1">
              <img src={logoIcon} alt="" className="w-full h-full object-cover" />
            </div>
            <span className="font-display font-bold text-xl">SkyBooker</span>
          </Link>
        </div>

        <div className="w-full max-w-md">
          <div className="mb-10 text-center lg:text-left">
            <h1 className="font-display font-bold text-4xl tracking-tight mb-3">
              {mode === "login" ? "Welcome back" : "Elevate your travel"}
            </h1>
            <p className="text-muted-foreground text-base leading-relaxed">
              {mode === "login" ? "Log in to manage your bookings and explore new destinations." : "Create your account to unlock exclusive fares and priority boarding."}
            </p>
          </div>

          <button 
            type="button" 
            onClick={handleGoogleLogin} 
            className="w-full inline-flex items-center justify-center gap-3 px-6 py-4 rounded-2xl border border-border/50 bg-card hover:bg-muted hover:border-border transition-all duration-300 group shadow-sm hover:shadow-md"
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5 group-hover:scale-110 transition-transform"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
            <span className="font-semibold text-sm">Continue with Google</span>
          </button>

          <div className="my-8 flex items-center gap-4 text-xs font-bold text-muted-foreground uppercase tracking-widest">
            <span className="flex-1 h-px bg-border/50" /> or with email <span className="flex-1 h-px bg-border/50" />
          </div>

          <form onSubmit={submit} className="space-y-4">
            {mode === "signup" && (
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <Field label="Full name">
                    <input required name="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} className="form-input" placeholder="Jane Doe" />
                  </Field>
                </div>
                <Field label="Phone">
                  <input required name="phone" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={20} className="form-input" placeholder="+91 98765 43210" />
                </Field>
                <Field label="Nationality">
                  <input required name="nationality" value={nationality} onChange={(e) => setNationality(e.target.value)} maxLength={80} className="form-input" placeholder="India" />
                </Field>
                <div className="col-span-2">
                  <Field label="Role">
                    <select required name="role" value={role} onChange={(e) => setRole(e.target.value as typeof role)} className="form-input">
                      <option value="PASSENGER">Passenger</option>
                      <option value="STAFF">Staff</option>
                      <option value="ADMIN">Admin</option>
                    </select>
                  </Field>
                </div>
              </div>
            )}
            <Field label="Email address" icon={<Mail className="w-3.5 h-3.5" />}>
              <input required name="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={255} className="form-input" placeholder="you@example.com" />
            </Field>
            <div className="relative">
              <Field label="Password" icon={<Lock className="w-3.5 h-3.5" />}>
                <input required name="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={8} maxLength={72} className="form-input" placeholder="At least 8 characters" />
              </Field>
              {mode === "login" && (
                <div className="absolute right-0 top-0">
                  <ForgotPasswordDialog />
                </div>
              )}
            </div>

            {status && (
              <div className={`mt-4 rounded-2xl border px-5 py-4 text-sm flex items-center gap-3 animate-in fade-in zoom-in-95 duration-300 ${status.includes("created") ? "border-green-500/20 bg-green-500/5 text-green-600" : "border-red-500/20 bg-red-500/5 text-red-600"}`}>
                {status.includes("created") ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <div className="w-1.5 h-1.5 rounded-full bg-red-500 shrink-0" />}
                <p className="font-medium">{status}</p>
              </div>
            )}

            <button 
              type="submit" 
              disabled={busy} 
              className="mt-8 w-full px-6 py-4 rounded-2xl bg-primary text-primary-foreground font-bold hover:scale-[1.01] active:scale-95 transition-all shadow-lg shadow-primary/20 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {busy ? <div className="w-5 h-5 border-2 border-primary-foreground/30 border-t-primary-foreground animate-spin rounded-full" /> : mode === "login" ? "Sign In" : "Create Account"}
              {!busy && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          <p className="mt-10 text-sm text-center text-muted-foreground font-medium">
            {mode === "login" ? (
              <>Don't have an account? <Link to="/signup" className="text-primary font-bold hover:underline underline-offset-4 ml-1">Join SkyBooker</Link></>
            ) : (
              <>Already a member? <Link to="/login" className="text-primary font-bold hover:underline underline-offset-4 ml-1">Sign in here</Link></>
            )}
          </p>

          <style>{`
            .form-input {
              background: var(--color-muted);
              width: 100%;
              padding: 0.85rem 1.15rem;
              border-radius: 1rem;
              font-size: 0.95rem;
              border: 2px solid transparent;
              outline: none;
              color: inherit;
              transition: all 0.2s;
            }
            .form-input:focus {
              border-color: var(--color-accent);
              background: var(--color-card);
              box-shadow: 0 0 0 4px color-mix(in srgb, var(--color-accent) 15%, transparent);
            }
          `}</style>
        </div>
      </div>
    </div>
  );
}

function ForgotPasswordDialog() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.forgotPassword(email);
      setSent(true);
      toast.success("Reset link sent!");
    } catch (err: any) {
      toast.error(err.message || "Failed to send reset link");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <button className="text-[11px] font-bold text-muted-foreground hover:text-primary transition-colors tracking-tight uppercase">Forgot Password?</button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md rounded-3xl p-8 border-none shadow-2xl">
        <DialogHeader className="mb-6">
          <DialogTitle className="text-2xl font-display font-bold">Reset Password</DialogTitle>
          <DialogDescription className="text-muted-foreground font-medium pt-2">
            Enter your email and we'll send you a secure link to reset your password.
          </DialogDescription>
        </DialogHeader>
        {!sent ? (
          <form onSubmit={handleSubmit} className="space-y-6">
            <Field label="Email Address">
              <input 
                required 
                type="email" 
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
                className="form-input bg-muted/50" 
                placeholder="you@example.com" 
              />
            </Field>
            <Button 
              type="submit" 
              disabled={loading} 
              className="w-full h-14 rounded-2xl bg-primary font-bold text-lg hover:scale-[1.02] transition-transform"
            >
              {loading ? "Sending..." : "Send Reset Link"}
            </Button>
          </form>
        ) : (
          <div className="text-center py-8 animate-in zoom-in-95 duration-500">
            <div className="w-16 h-16 bg-green-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 className="w-8 h-8 text-green-500" />
            </div>
            <h3 className="text-xl font-bold mb-2">Check your inbox</h3>
            <p className="text-muted-foreground font-medium mb-8">We've sent password reset instructions to <span className="text-foreground">{email}</span></p>
            <Button variant="outline" className="w-full h-14 rounded-2xl font-bold" onClick={() => setSent(false)}>
              Back to Sign In
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, icon, children }: { label: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs font-bold text-muted-foreground mb-2 flex items-center gap-2 tracking-wide uppercase">{icon}{label}</span>
      {children}
    </label>
  );
}

function Badge({ children, className }: { children: React.ReactNode; className?: string }) {
  return <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 ${className}`}>{children}</span>;
}
