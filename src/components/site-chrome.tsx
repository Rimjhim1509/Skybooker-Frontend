import { Link } from "@tanstack/react-router";
import { LogOut, User, Shield } from "lucide-react";
import logoIcon from "@/assets/logo-icon.png";
import { useState, useEffect } from "react";
import { readAuth, clearAuth } from "@/lib/auth-store";
import type { AuthSession } from "@/lib/types";
import { NotificationBell } from "./notification-bell";

export function SiteHeader() {
  const [auth, setAuth] = useState<AuthSession | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check auth on mount
    const session = readAuth();
    setAuth(session);
    setLoading(false);
  }, []);

  const handleLogout = () => {
    clearAuth();
    setAuth(null);
    window.location.href = "/";
  };

  return (
    <header className="sticky top-0 z-50 backdrop-blur-xl bg-background/75 border-b border-border">
      <div className="container mx-auto px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-full overflow-hidden border border-border shadow-sm group-hover:scale-105 transition-transform bg-white">
              <img src={logoIcon} alt="" className="w-full h-full object-cover p-1" />
            </div>
            <span className="font-display font-bold text-xl tracking-tight">SkyBooker</span>
          </Link>
          <nav className="hidden md:flex items-center gap-6 text-base font-medium">
            <Link to="/" className="text-muted-foreground hover:text-foreground transition-colors">Search</Link>
            <Link to="/profile" hash="trips" className="text-muted-foreground hover:text-foreground transition-colors">My Trips</Link>
            <Link to="/profile" hash="checkin" className="text-muted-foreground hover:text-foreground transition-colors">Check-in</Link>
            <Link to="/profile" hash="help" className="text-muted-foreground hover:text-foreground transition-colors">Help</Link>
          </nav>
        </div>
        <div className="flex items-center gap-2">
          {!loading && auth ? (
            <>
              {(auth.role === "ADMIN" || auth.role === "STAFF") && (
                <button 
                  onClick={() => window.location.href = "/staff"}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium text-muted-foreground hover:text-primary hover:bg-primary/5 transition-all"
                >
                  <Shield className="w-4 h-4" />
                  Dashboard
                </button>
              )}
              <NotificationBell />
              <Link
                to="/profile"
                className="flex items-center gap-2 text-sm font-medium px-3 py-2 rounded-lg hover:bg-muted transition-colors"
              >
                <div className="w-8 h-8 rounded-full bg-linear-to-br from-primary to-primary/70 flex items-center justify-center text-primary-foreground font-semibold text-sm shadow-sm">
                  {auth.name.charAt(0).toUpperCase()}
                </div>
                <span className="hidden md:inline">{auth.name}</span>
              </Link>
              <button
                onClick={handleLogout}
                className="text-sm font-medium px-4 py-2 rounded-lg text-destructive hover:bg-destructive/10 transition-colors flex items-center gap-2"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden md:inline">Logout</span>
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-sm font-medium px-4 py-2 rounded-lg hover:bg-muted transition-colors">Log in</Link>
              <Link to="/signup" className="text-sm font-medium px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:opacity-90 transition-opacity">Sign up</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-border bg-muted/30">
      <div className="container mx-auto px-6 py-12 grid md:grid-cols-4 gap-8 text-sm">
        <div>
          <div className="flex items-center gap-2.5 mb-4">
            <div className="w-8 h-8 rounded-full overflow-hidden border border-border bg-white p-0.5">
              <img src={logoIcon} alt="" className="w-full h-full object-cover" />
            </div>
            <span className="font-display font-bold text-lg">SkyBooker</span>
          </div>
          <p className="text-muted-foreground">Search. Book. Fly. Effortlessly.</p>
        </div>
        <div>
          <h4 className="font-semibold mb-3">Company</h4>
          <ul className="space-y-2 text-muted-foreground">
            <li>About</li><li>Careers</li><li>Press</li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold mb-3">Support</h4>
          <ul className="space-y-2 text-muted-foreground">
            <li>Help Center</li><li>Cancellation</li><li>Refunds</li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold mb-3">Legal</h4>
          <ul className="space-y-2 text-muted-foreground">
            <li>Privacy</li><li>Terms</li><li>Cookies</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border py-6 text-center text-xs text-muted-foreground">
        © 2026 SkyBooker — Confidential | Internal Use Only
      </div>
    </footer>
  );
}
