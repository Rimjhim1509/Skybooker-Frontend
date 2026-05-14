import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { formatINR } from "@/lib/format";
import { CheckCircle2, XCircle, Search, Plus, X } from "lucide-react";
import { readAuth } from "@/lib/auth-store";
import { api } from "@/lib/api";

export const Route = createFileRoute("/staff/bookings")({
  component: AdminBookingsPage,
});

function AdminBookingsPage() {
  const auth = readAuth();
  const isStaffOrAdmin = auth?.role === "ADMIN" || auth?.role === "STAFF";
  const [loading, setLoading] = useState(true);
  const [bookings, setBookings] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);

  const [newBooking, setNewBooking] = useState({
    flightId: 1,
    userId: auth?.userId || 1,
    baseFare: 5000,
    tripType: "ONE_WAY",
    contactEmail: "passenger@skybooker.local",
    contactPhone: "+910000000000"
  });

  useEffect(() => {
    api.getAllBookings()
      .then(setBookings)
      .finally(() => setLoading(false));
  }, []);

  const updateStatus = async (id: number, status: string) => {
    try {
      await api.updateBookingStatus(id, status);
      setBookings((cur) => cur.map((b) => b.id === id ? { ...b, status } : b));
      alert(`Booking ${id} status updated to ${status}`);
    } catch (err) {
      alert("Failed to update booking status.");
    }
  };

  const handleAddBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await api.createBooking(newBooking);
      // Fetch all bookings again or just prepend
      setBookings([created, ...bookings]);
      setShowAddModal(false);
      alert("Booking added successfully!");
    } catch (err: any) {
      alert(`Failed to add booking: ${err.message}`);
    }
  };

  const filtered = bookings.filter((b) => 
    b.pnrCode?.toLowerCase().includes(search.toLowerCase()) || 
    String(b.userId).includes(search.toLowerCase())
  );

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-display font-bold">Booking Management</h1>
          <p className="text-muted-foreground mt-1">View, confirm, and cancel passenger bookings.</p>
        </div>
        {isStaffOrAdmin && (
          <button 
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:opacity-90 transition-opacity"
          >
            <Plus className="w-4 h-4" /> Add Booking
          </button>
        )}
      </div>

      <div className="bg-card border border-border rounded-2xl shadow-card overflow-hidden">
        <div className="p-4 border-b border-border bg-muted/20 flex gap-4">
          <div className="relative max-w-sm w-full">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input 
              type="text" 
              placeholder="Search by PNR or User ID..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-card border border-border rounded-lg pl-10 pr-4 py-2 text-sm focus:ring-1 focus:ring-primary outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/50 border-b border-border">
              <tr>
                <th className="px-6 py-4 font-medium text-muted-foreground">PNR / ID</th>
                <th className="px-6 py-4 font-medium text-muted-foreground">Passenger</th>
                <th className="px-6 py-4 font-medium text-muted-foreground">Flight</th>
                <th className="px-6 py-4 font-medium text-muted-foreground">Amount</th>
                <th className="px-6 py-4 font-medium text-muted-foreground">Status</th>
                <th className="px-6 py-4 font-medium text-muted-foreground text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading && <tr><td colSpan={6} className="px-6 py-8 text-center text-muted-foreground">Loading bookings...</td></tr>}
              {!loading && filtered.length === 0 && (
                <tr><td colSpan={6} className="px-6 py-8 text-center text-muted-foreground">No bookings found.</td></tr>
              )}
              {!loading && filtered.map((b) => (
                <tr key={b.id || b.bookingId} className="hover:bg-muted/30 transition-colors">
                  <td className="px-6 py-4">
                    <div className="font-semibold text-primary">{b.pnrCode || "N/A"}</div>
                    <div className="text-xs text-muted-foreground">#{b.id || b.bookingId}</div>
                  </td>
                  <td className="px-6 py-4 font-medium">User #{b.userId}</td>
                  <td className="px-6 py-4">
                    <div className="font-medium">Flight #{b.flightId}</div>
                    <div className="text-xs text-muted-foreground">{b.tripType}</div>
                  </td>
                  <td className="px-6 py-4 font-medium">{formatINR(b.totalFare || b.baseFare)}</td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
                      b.status === 'CONFIRMED' || b.status === 'COMPLETED' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' : 
                      b.status === 'CANCELLED' ? 'bg-destructive/10 text-destructive border-destructive/20' : 
                      'bg-amber-500/10 text-amber-600 border-amber-500/20'
                    }`}>
                      {b.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-2">
                      {b.status === 'PENDING' && (
                        <button onClick={() => updateStatus(b.id || b.bookingId, 'CONFIRMED')} className="p-1.5 text-emerald-600 hover:bg-emerald-500/10 rounded transition-colors" title="Confirm">
                          <CheckCircle2 className="w-4 h-4" />
                        </button>
                      )}
                      {b.status !== 'CANCELLED' && (
                        <button onClick={() => updateStatus(b.id || b.bookingId, 'CANCELLED')} className="p-1.5 text-destructive hover:bg-destructive/10 rounded transition-colors" title="Cancel">
                          <XCircle className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-card w-full max-w-sm rounded-2xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-6 border-b border-border">
              <h2 className="text-xl font-display font-bold">Add New Booking</h2>
              <button onClick={() => setShowAddModal(false)} className="text-muted-foreground hover:text-foreground">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddBooking} className="p-6 space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground uppercase">Flight ID</label>
                <input required type="number" value={newBooking.flightId} onChange={e => setNewBooking({...newBooking, flightId: parseInt(e.target.value)})} className="w-full bg-muted border border-border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary/50 text-sm" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground uppercase">User ID</label>
                <input required type="number" value={newBooking.userId} onChange={e => setNewBooking({...newBooking, userId: parseInt(e.target.value)})} className="w-full bg-muted border border-border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary/50 text-sm" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground uppercase">Base Fare (INR)</label>
                <input required type="number" value={newBooking.baseFare} onChange={e => setNewBooking({...newBooking, baseFare: parseInt(e.target.value)})} className="w-full bg-muted border border-border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary/50 text-sm" />
              </div>

              <div className="pt-4 flex gap-3 justify-end">
                <button type="button" onClick={() => setShowAddModal(false)} className="px-5 py-2 rounded-lg font-medium hover:bg-muted text-muted-foreground transition-colors">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:opacity-90 transition-opacity">
                  Create Booking
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

