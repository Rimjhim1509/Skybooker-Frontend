import { Bell, Mail, Info, CheckCircle2, X } from "lucide-react";
import { useNotifications } from "@/hooks/use-notifications";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { formatDistanceToNow } from "date-fns";
import { readAuth } from "@/lib/auth-store";
import { Badge } from "@/components/ui/badge";

export function NotificationBell() {
  const auth = readAuth();
  const { notifications, unreadCount, markRead, markAllRead } = useNotifications(auth?.userId);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="w-5 h-5" />
          {unreadCount > 0 && (
            <Badge 
              variant="destructive" 
              className="absolute -top-1 -right-1 w-5 h-5 flex items-center justify-center p-0 text-[10px]"
            >
              {unreadCount > 9 ? "9+" : unreadCount}
            </Badge>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 p-0 shadow-2xl border-border/50">
        <div className="p-4 flex items-center justify-between bg-muted/50">
          <h3 className="font-semibold text-sm">Notifications</h3>
          {unreadCount > 0 && (
            <Button 
              variant="ghost" 
              size="sm" 
              className="h-7 text-xs px-2"
              onClick={() => auth && markAllRead.mutate(auth.userId)}
            >
              Mark all as read
            </Button>
          )}
        </div>
        <DropdownMenuSeparator className="m-0" />
        <ScrollArea className="h-[400px]">
          {notifications.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              <Mail className="w-8 h-8 mx-auto mb-2 opacity-20" />
              <p className="text-sm">No notifications yet</p>
            </div>
          ) : (
            notifications.map((n) => (
              <DropdownMenuItem 
                key={n.id} 
                className={`p-4 flex flex-col items-start gap-1 cursor-pointer transition-colors ${!n.read ? "bg-accent/5" : "opacity-70"}`}
                onSelect={() => !n.read && markRead.mutate(n.id)}
              >
                <div className="flex w-full justify-between items-start">
                  <div className="flex items-center gap-2">
                    {n.type === "EMAIL" ? <Mail className="w-3.5 h-3.5 text-blue-500" /> : <Info className="w-3.5 h-3.5 text-amber-500" />}
                    <span className={`text-xs font-semibold ${!n.read ? "text-foreground" : "text-muted-foreground"}`}>
                      {n.subject}
                    </span>
                  </div>
                  {!n.read && <div className="w-2 h-2 rounded-full bg-accent mt-1" />}
                </div>
                <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                  {n.message}
                </p>
                <span className="text-[10px] text-muted-foreground mt-1">
                  {formatDistanceToNow(new Date(n.sentAt), { addSuffix: true })}
                </span>
              </DropdownMenuItem>
            ))
          )}
        </ScrollArea>
        <DropdownMenuSeparator className="m-0" />
        <Button variant="ghost" className="w-full h-10 text-xs rounded-none" asChild>
          <a href="/notifications">View all notifications</a>
        </Button>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
