import { createFileRoute } from "@tanstack/react-router";
import { SiteHeader, SiteFooter } from "@/components/site-chrome";
import { useNotifications } from "@/hooks/use-notifications";
import { readAuth } from "@/lib/auth-store";
import { Mail, Info, Bell, CheckCircle2, Trash2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

export const Route = createFileRoute("/notifications")({
  component: NotificationsPage,
});

function NotificationsPage() {
  const auth = readAuth();
  const { notifications, unreadCount, markRead, markAllRead } = useNotifications(auth?.userId);

  if (!auth) return <div className="p-20 text-center">Please login to view notifications</div>;

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1 container mx-auto px-6 py-12 max-w-4xl">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-display font-bold">Notifications</h1>
            <p className="text-muted-foreground mt-1">Stay updated with your flight bookings and alerts.</p>
          </div>
          {unreadCount > 0 && (
            <Button onClick={() => markAllRead.mutate(auth.userId)} variant="outline" size="sm">
              Mark all as read
            </Button>
          )}
        </div>

        <div className="space-y-4">
          {notifications.length === 0 ? (
            <div className="bg-card rounded-2xl border border-dashed border-border p-20 text-center">
              <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                <Bell className="w-8 h-8 text-muted-foreground opacity-50" />
              </div>
              <h3 className="text-lg font-semibold">All caught up!</h3>
              <p className="text-muted-foreground">You don't have any notifications at the moment.</p>
            </div>
          ) : (
            notifications.map((n) => (
              <div 
                key={n.id} 
                className={`group bg-card rounded-2xl border transition-all p-6 flex gap-4 ${!n.read ? "border-accent bg-accent/5" : "border-border opacity-80"}`}
              >
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${!n.read ? "bg-accent/10 text-accent" : "bg-muted text-muted-foreground"}`}>
                  {n.type === "EMAIL" ? <Mail className="w-6 h-6" /> : <Info className="w-6 h-6" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className={`font-semibold ${!n.read ? "text-foreground" : "text-muted-foreground"}`}>
                      {n.subject}
                    </h3>
                    {!n.read && <Badge variant="default" className="text-[10px] h-4 px-1">New</Badge>}
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed mb-3">
                    {n.message}
                  </p>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(n.sentAt), { addSuffix: true })}
                    </span>
                    {!n.read && (
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="h-8 text-xs hover:bg-accent/20"
                        onClick={() => markRead.mutate(n.id)}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />
                        Mark as read
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
