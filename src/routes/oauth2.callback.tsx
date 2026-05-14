import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { writeAuth } from "@/lib/auth-store";

export const Route = createFileRoute("/oauth2/callback")({
  head: () => ({ meta: [{ title: "Completing login..." }] }),
  component: OAuth2CallbackPage,
});

function OAuth2CallbackPage() {
  const navigate = useNavigate();

  useEffect(() => {
    // Extract token from URL hash fragment
    const hash = window.location.hash.substring(1);
    const params = new URLSearchParams(hash);
    const token = params.get("token");
    const error = params.get("error");

    if (error) {
      console.error("OAuth2 error:", error);
      navigate({ to: "/login", search: { error: "oauth2_failed" } as never });
      return;
    }

    if (!token) {
      console.error("No token in OAuth2 callback");
      navigate({ to: "/login", search: { error: "no_token" } as never });
      return;
    }

    try {
      // Decode JWT to get user info (header.payload.signature)
      const parts = token.split(".");
      if (parts.length !== 3) {
        throw new Error("Invalid token format");
      }

      const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
      const padded = base64.padEnd(base64.length + (4 - base64.length % 4) % 4, "=");
      const payload = JSON.parse(atob(padded));

      // Store in auth store with the token and decoded info
      writeAuth({
        token,
        tokenType: "Bearer",
        expiresIn: payload.exp ? payload.exp - Math.floor(Date.now() / 1000) : 86400,
        userId: Number(payload.userId) || 0,
        name: payload.name || "User",
        email: payload.email || payload.sub || "",
        role: payload.role || "PASSENGER",
        provider: payload.provider || "google",
        pictureUrl: payload.pictureUrl,
      });

      if (payload.role === "ADMIN" || payload.role === "STAFF") {
        navigate({ to: "/staff" });
      } else {
        navigate({ to: "/profile" });
      }
    } catch (error) {
      console.error("Error processing OAuth2 token:", error);
      navigate({ to: "/login", search: { error: "token_error" } as never });
    }
  }, [navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4" />
        <p className="text-muted-foreground">Completing login...</p>
      </div>
    </div>
  );
}
