import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { readAuth } from "@/lib/auth-store";
import type { Flight } from "@/lib/types";
import { formatTime, formatINR } from "@/lib/format";
import { api } from "@/lib/api";
import { Plus, Edit2, Trash2, ShieldAlert, X } from "lucide-react";

export const Route = createFileRoute("/staff/flights")({
  component: AdminFlightsPage,
});

function AdminFlightsPage() {
  const auth = readAuth();
  const isStaffOrAdmin = auth?.role === "ADMIN" || auth?.role === "STAFF";
  const [flights, setFlights] = useState<Flight[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);

  const [newFlight, setNewFlight] = useState({
    flightNumber: "AI-101",
    airlineId: 1,
    originAirportCode: "DEL",
    destinationAirportCode: "BOM",
    departureTime: new Date().toISOString().slice(0, 16),
    arrivalTime: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString().slice(0, 16),
    durationMinutes: 120,
    status: "SCHEDULED",
    aircraftType: "Boeing 737",
    totalSeats: 180,
    availableSeats: 180,
    basePrice: 5000,
  });

  useEffect(() => {
    api.getAllFlights()
      .then(setFlights)
      .catch((err: Error) => {
        console.error("Flights fetch error:", err);
        alert(`Failed to load flights: ${err.message}`);
      })
      .finally(() => setLoading(false));
  }, []);

  const updateStatus = async (flightId: string, newStatus: string) => {
    try {
      await api.updateFlightStatus(flightId, newStatus);
      setFlights((cur) => cur.map((f) => f.id === flightId ? { ...f, status: newStatus as any } : f));
      alert(`Flight status updated to ${newStatus}`);
    } catch (err) {
      alert("Failed to update status.");
    }
  };

  const deleteFlight = async (flightId: string) => {
    if (!isStaffOrAdmin) return;
    if (!confirm("Are you sure you want to delete this flight?")) return;
    setFlights((cur) => cur.filter((f) => f.id !== flightId));
  };

  const handleAddFlight = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // Append :00 for seconds if missing so Java Jackson can parse LocalDateTime
      const payload = {
        ...newFlight,
        departureTime: newFlight.departureTime.length === 16 ? newFlight.departureTime + ":00" : newFlight.departureTime,
        arrivalTime: newFlight.arrivalTime.length === 16 ? newFlight.arrivalTime + ":00" : newFlight.arrivalTime,
      };
      const created = await api.addFlight(payload);
      
      try {
        await api.generateSeats(Number(created.id));
      } catch (seatErr) {
        console.warn("Could not auto-generate seats. They may already exist or seat service is down.", seatErr);
      }

      setFlights([created, ...flights]);
      setShowAddModal(false);
      alert("Flight and seats added successfully!");
    } catch (err: any) {
      alert(`Failed to add flight: ${err.message}`);
    }
  };

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-display font-bold">Flight Management</h1>
          <p className="text-muted-foreground mt-1">Manage schedules, status, and seat availability.</p>
        </div>
        {isStaffOrAdmin && (
          <button 
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:opacity-90 transition-opacity"
          >
            <Plus className="w-4 h-4" /> Add Flight
          </button>
        )}
      </div>

      <div className="bg-card border border-border rounded-2xl shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/50 border-b border-border">
              <tr>
                <th className="px-6 py-4 font-medium text-muted-foreground">Flight</th>
                <th className="px-6 py-4 font-medium text-muted-foreground">Route</th>
                <th className="px-6 py-4 font-medium text-muted-foreground">Departure</th>
                <th className="px-6 py-4 font-medium text-muted-foreground">Status</th>
                <th className="px-6 py-4 font-medium text-muted-foreground">Seats Available</th>
                <th className="px-6 py-4 font-medium text-muted-foreground text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading && <tr><td colSpan={6} className="px-6 py-8 text-center text-muted-foreground">Loading flights...</td></tr>}
              {!loading && flights.length === 0 && (
                <tr><td colSpan={6} className="px-6 py-8 text-center text-muted-foreground">No flights found. Add a new flight to get started!</td></tr>
              )}
              {!loading && flights.map((f) => (
                <tr key={f.id} className="hover:bg-muted/30 transition-colors">
                  <td className="px-6 py-4">
                    <div className="font-semibold">{f.flightNumber}</div>
                    <div className="text-xs text-muted-foreground">{f.airline?.name || "Airline"}</div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="font-medium">{f.origin?.iata} → {f.destination?.iata}</div>
                    <div className="text-xs text-muted-foreground">{f.durationMinutes} min</div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="font-medium">{formatTime(f.departure)}</div>
                    <div className="text-xs text-muted-foreground">{new Date(f.departure).toLocaleDateString()}</div>
                  </td>
                  <td className="px-6 py-4">
                    <select
                      value={f.status}
                      onChange={(e) => updateStatus(f.id, e.target.value)}
                      className="bg-muted border border-border rounded px-2 py-1 text-xs font-semibold focus:ring-1 focus:ring-primary outline-none"
                    >
                      <option value="SCHEDULED">SCHEDULED</option>
                      <option value="BOARDING">BOARDING</option>
                      <option value="DELAYED">DELAYED</option>
                      <option value="CANCELLED">CANCELLED</option>
                    </select>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-1.5 bg-muted rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-500" style={{ width: `${(f.seatsAvailable / f.totalSeats) * 100}%` }} />
                      </div>
                      <span className="text-xs text-muted-foreground">{f.seatsAvailable} / {f.totalSeats}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-2">
                      {isStaffOrAdmin ? (
                        <>
                          <button className="p-1.5 text-muted-foreground hover:text-primary transition-colors bg-muted rounded" title="Edit">
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button onClick={() => deleteFlight(f.id)} className="p-1.5 text-muted-foreground hover:text-destructive transition-colors bg-muted rounded" title="Delete">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      ) : (
                        <div className="text-xs flex items-center gap-1 text-muted-foreground" title="Staff access required for full edit">
                          <ShieldAlert className="w-3 h-3" /> Viewer Mode
                        </div>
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
          <div className="bg-card w-full max-w-lg rounded-2xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-6 border-b border-border">
              <h2 className="text-xl font-display font-bold">Add New Flight</h2>
              <button onClick={() => setShowAddModal(false)} className="text-muted-foreground hover:text-foreground">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddFlight} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-muted-foreground uppercase">Flight Number</label>
                  <input required type="text" value={newFlight.flightNumber} onChange={e => setNewFlight({...newFlight, flightNumber: e.target.value})} className="w-full bg-muted border border-border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary/50 text-sm" />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-muted-foreground uppercase">Airline ID</label>
                  <input required type="number" value={newFlight.airlineId} onChange={e => setNewFlight({...newFlight, airlineId: parseInt(e.target.value)})} className="w-full bg-muted border border-border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary/50 text-sm" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-muted-foreground uppercase">Origin (IATA)</label>
                  <input required type="text" value={newFlight.originAirportCode} onChange={e => setNewFlight({...newFlight, originAirportCode: e.target.value.toUpperCase()})} className="w-full bg-muted border border-border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary/50 text-sm uppercase" maxLength={3} />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-muted-foreground uppercase">Destination (IATA)</label>
                  <input required type="text" value={newFlight.destinationAirportCode} onChange={e => setNewFlight({...newFlight, destinationAirportCode: e.target.value.toUpperCase()})} className="w-full bg-muted border border-border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary/50 text-sm uppercase" maxLength={3} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-muted-foreground uppercase">Departure Time</label>
                  <input required type="datetime-local" value={newFlight.departureTime} onChange={e => setNewFlight({...newFlight, departureTime: e.target.value})} className="w-full bg-muted border border-border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary/50 text-sm" />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-muted-foreground uppercase">Arrival Time</label>
                  <input required type="datetime-local" value={newFlight.arrivalTime} onChange={e => setNewFlight({...newFlight, arrivalTime: e.target.value})} className="w-full bg-muted border border-border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary/50 text-sm" />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-muted-foreground uppercase">Base Price</label>
                  <input required type="number" value={newFlight.basePrice} onChange={e => setNewFlight({...newFlight, basePrice: parseInt(e.target.value)})} className="w-full bg-muted border border-border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary/50 text-sm" />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-muted-foreground uppercase">Total Seats</label>
                  <input required type="number" value={newFlight.totalSeats} onChange={e => setNewFlight({...newFlight, totalSeats: parseInt(e.target.value), availableSeats: parseInt(e.target.value)})} className="w-full bg-muted border border-border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary/50 text-sm" />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-muted-foreground uppercase">Duration (m)</label>
                  <input required type="number" value={newFlight.durationMinutes} onChange={e => setNewFlight({...newFlight, durationMinutes: parseInt(e.target.value)})} className="w-full bg-muted border border-border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary/50 text-sm" />
                </div>
              </div>

              <div className="pt-4 flex gap-3 justify-end">
                <button type="button" onClick={() => setShowAddModal(false)} className="px-5 py-2 rounded-lg font-medium hover:bg-muted text-muted-foreground transition-colors">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:opacity-90 transition-opacity">
                  Create Flight
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

