import { createFileRoute } from "@tanstack/react-router";
import { readAuth } from "@/lib/auth-store";
import { TrendingUp, Users, Plane, IndianRupee } from "lucide-react";
import { formatINR } from "@/lib/format";
import { api } from "@/lib/api";
import { useEffect, useState } from "react";

export const Route = createFileRoute("/admin/")({
  component: AdminDashboardOverview,
});

function AdminDashboardOverview() {
  const auth = readAuth();
  const isAdmin = auth?.role === "ADMIN";
  const [stats, setStats] = useState({ flights: 0, bookings: 0, users: 0 });
  const [recentBookings, setRecentBookings] = useState<any[]>([]);
  const [flightStatusStats, setFlightStatusStats] = useState({ total: 0, onTime: 0, delayed: 0, cancelled: 0 });

  useEffect(() => {
    Promise.all([
      api.getAllFlights().catch(() => []),
      api.getAllBookings().catch(() => []),
      isAdmin ? api.getAllUsers().catch(() => []) : Promise.resolve([])
    ]).then(([flights, bookings, users]) => {
      setStats({ flights: flights.length, bookings: bookings.length, users: users.length });
      
      const sortedBookings = [...bookings].sort((a, b) => {
        const dateA = a.bookedAt ? new Date(a.bookedAt).getTime() : 0;
        const dateB = b.bookedAt ? new Date(b.bookedAt).getTime() : 0;
        return dateB - dateA;
      });
      setRecentBookings(sortedBookings.slice(0, 4));

      const onTime = flights.filter(f => f.status === "ON_TIME" || f.status === "SCHEDULED").length;
      const delayed = flights.filter(f => f.status === "DELAYED").length;
      const cancelled = flights.filter(f => f.status === "CANCELLED").length;
      setFlightStatusStats({ total: flights.length, onTime, delayed, cancelled });
    });
  }, [isAdmin]);

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold">Welcome back, {auth?.name}</h1>
        <p className="text-muted-foreground mt-1">Here is what's happening across SkyBooker today.</p>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard title="Active Flights" value={String(stats.flights)} icon={<Plane className="w-5 h-5 text-blue-500" />} trend="Live from API" />
        <StatCard title="Total Users" value={String(stats.users)} icon={<Users className="w-5 h-5 text-emerald-500" />} trend="Active accounts" />
        <StatCard title="Today's Bookings" value={String(stats.bookings)} icon={<TrendingUp className="w-5 h-5 text-amber-500" />} trend="Total volume" />
        
        {isAdmin && (
          <StatCard title="Monthly Revenue" value={formatINR(4250000)} icon={<IndianRupee className="w-5 h-5 text-indigo-500" />} trend="+8.4% vs last month" />
        )}
      </div>

      {isAdmin && (
        <div className="bg-destructive/10 border border-destructive/20 rounded-xl p-6 mb-8 text-sm text-destructive">
          <strong>Note on Analytics:</strong> The analytics data above is currently mocked for UI demonstration purposes. The backend microservices require an Analytics/Reporting endpoint to be built to provide live revenue and occupancy metrics.
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-8">
        <div className="bg-card border border-border rounded-2xl p-6 shadow-card">
          <h2 className="font-display font-semibold text-lg mb-4">Recent Bookings</h2>
          {recentBookings.length === 0 ? (
            <div className="text-sm text-muted-foreground grid place-items-center h-32">
              No recent bookings found.
            </div>
          ) : (
            <div className="space-y-4">
              {recentBookings.map((b) => (
                <div key={b.bookingId} className="flex justify-between items-center text-sm p-3 border border-border rounded-lg bg-muted/20">
                  <div>
                    <div className="font-semibold">{b.bookingReference}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">User ID: {b.userId}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-medium text-primary">{formatINR(b.totalFare || b.baseFare || 0)}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">{b.bookedAt ? new Date(b.bookedAt).toLocaleDateString() : 'N/A'}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        
        <div className="bg-card border border-border rounded-2xl p-6 shadow-card">
          <h2 className="font-display font-semibold text-lg mb-4">Flight Status Overview</h2>
          <div className="space-y-4">
            <StatusRow label="On Time" count={flightStatusStats.onTime} total={Math.max(1, flightStatusStats.total)} color="bg-emerald-500" />
            <StatusRow label="Delayed" count={flightStatusStats.delayed} total={Math.max(1, flightStatusStats.total)} color="bg-amber-500" />
            <StatusRow label="Cancelled" count={flightStatusStats.cancelled} total={Math.max(1, flightStatusStats.total)} color="bg-destructive" />
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon, trend }: { title: string; value: string; icon: React.ReactNode; trend: string }) {
  return (
    <div className="bg-card border border-border rounded-2xl p-6 shadow-card flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-medium text-muted-foreground">{title}</h3>
        <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
          {icon}
        </div>
      </div>
      <div className="mt-auto">
        <div className="text-3xl font-display font-bold">{value}</div>
        <p className="text-xs text-muted-foreground mt-1">{trend}</p>
      </div>
    </div>
  );
}

function StatusRow({ label, count, total, color }: { label: string; count: number; total: number; color: string }) {
  const percent = Math.round((count / total) * 100);
  return (
    <div>
      <div className="flex justify-between text-sm mb-1.5">
        <span className="font-medium">{label}</span>
        <span className="text-muted-foreground">{count} flights ({percent}%)</span>
      </div>
      <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
        <div className={`h-full ${color}`} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
