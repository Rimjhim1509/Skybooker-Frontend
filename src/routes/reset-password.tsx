import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Lock, CheckCircle2, ArrowRight } from "lucide-react";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/reset-password")({
  validateSearch: (search: Record<string, unknown>) => {
    return {
      token: (search.token as string) || "",
    };
  },
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const { token } = Route.useSearch();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    setLoading(true);
    try {
      await api.resetPassword({ token, newPassword: password });
      setDone(true);
      toast.success("Password reset successful!");
    } catch (err: any) {
      toast.error(err.message || "Failed to reset password");
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-muted/20">
        <div className="bg-card p-8 rounded-3xl border shadow-xl max-w-md text-center">
          <div className="w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center mx-auto mb-6 text-destructive">
            <Lock className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-display font-bold mb-2">Invalid Reset Link</h1>
          <p className="text-muted-foreground mb-8">This password reset link is invalid or has expired.</p>
          <Button className="w-full" onClick={() => navigate({ to: "/login" })}>Back to Login</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-muted/20">
      <div className="bg-card w-full max-w-md p-10 rounded-[2.5rem] border shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-amber" />
        
        {!done ? (
          <>
            <div className="mb-8">
              <h1 className="text-3xl font-display font-bold tracking-tight mb-2">New Password</h1>
              <p className="text-muted-foreground font-medium">Create a strong password to secure your account.</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest ml-1">New Password</label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input 
                      required 
                      type="password" 
                      value={password} 
                      onChange={(e) => setPassword(e.target.value)} 
                      minLength={8}
                      className="form-input pl-11" 
                      placeholder="At least 8 characters"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest ml-1">Confirm Password</label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input 
                      required 
                      type="password" 
                      value={confirmPassword} 
                      onChange={(e) => setConfirmPassword(e.target.value)} 
                      className="form-input pl-11" 
                      placeholder="Repeat your password"
                    />
                  </div>
                </div>
              </div>

              <Button 
                type="submit" 
                disabled={loading} 
                className="w-full h-14 rounded-2xl bg-primary font-bold text-lg hover:scale-[1.02] transition-transform shadow-lg shadow-primary/20"
              >
                {loading ? "Updating..." : "Reset Password"}
                {!loading && <ArrowRight className="ml-2 w-5 h-5" />}
              </Button>
            </form>
          </>
        ) : (
          <div className="text-center py-6 animate-in zoom-in-95 duration-500">
            <div className="w-20 h-20 bg-green-500/10 rounded-full flex items-center justify-center mx-auto mb-8">
              <CheckCircle2 className="w-10 h-10 text-green-500" />
            </div>
            <h1 className="text-3xl font-display font-bold mb-3 tracking-tight">All set!</h1>
            <p className="text-muted-foreground font-medium mb-10 leading-relaxed text-lg">Your password has been successfully updated. You can now sign in with your new credentials.</p>
            <Button 
              className="w-full h-14 rounded-2xl bg-primary font-bold text-lg"
              onClick={() => navigate({ to: "/login" })}
            >
              Back to Login
            </Button>
          </div>
        )}
      </div>

      <style>{`
        .form-input {
          background: var(--color-muted);
          width: 100%;
          padding: 1rem 1.25rem;
          border-radius: 1.25rem;
          font-size: 1rem;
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
  );
}
