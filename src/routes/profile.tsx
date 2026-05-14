import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { 
  LogOut, User, Mail, Shield, 
  Calendar, CheckCircle2, XCircle, DollarSign, 
  Plane, MapPin, Hash, Ticket, Info, ChevronRight, X, User2, MapPinIcon
} from "lucide-react";
import { SiteHeader, SiteFooter } from "@/components/site-chrome";
import { readAuth, clearAuth } from "@/lib/auth-store";
import type { AuthSession } from "@/lib/types";
import { PassengerProfileCard } from "@/components/PassengerProfileCard";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [{ title: "My Bookings — SkyBooker" }],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const navigate = useNavigate();
  const [auth, setAuth] = useState<AuthSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [bookings, setBookings] = useState<any[]>([]);
  const [stats, setStats] = useState({
    booked: 0,
    done: 0,
    cancelled: 0,
    spends: 0
  });
  const [selectedBooking, setSelectedBooking] = useState<any | null>(null);
  const [passengerDetails, setPassengerDetails] = useState<any[]>([]);
  const [detailsLoading, setDetailsLoading] = useState(false);

  useEffect(() => {
    const session = readAuth();
    if (!session) {
      navigate({ to: "/login" });
      return;
    }
    setAuth(session);
    
    const fetchData = async () => {
      try {
        const { api } = await import("@/lib/api");
        const allBookings = await api.getAllBookings();
        const userBookings = allBookings.filter(b => b.userId === session.userId);
        
        // Fetch flight details for each booking to show city names
        const bookingsWithFlights = await Promise.all(
          userBookings.map(async (b) => {
            try {
              const flight = await api.getFlight(String(b.flightId));
              return { ...b, flight };
            } catch {
              return { ...b, flight: null };
            }
          })
        );

        setBookings(bookingsWithFlights);
        setStats({
          booked: userBookings.length,
          done: userBookings.filter(b => b.status === "COMPLETED").length,
          cancelled: userBookings.filter(b => b.status === "CANCELLED").length,
          spends: userBookings.reduce((acc, b) => acc + (b.totalFare || 0), 0)
        });
      } catch (err) {
        console.error("Failed to fetch dashboard data:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50/50">
        <div className="flex flex-col items-center gap-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary" />
          <p className="text-sm font-medium text-muted-foreground">Loading your flight history...</p>
        </div>
      </div>
    );
  }

  if (!auth) return null;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50/50">
      <SiteHeader />
      
      <main className="flex-1 container mx-auto px-6 py-10">
        <div className="flex flex-col lg:flex-row gap-8">
          
          {/* Left Column: Profile Card */}
          <div className="lg:w-[350px] shrink-0">
            <PassengerProfileCard user={auth} bookings={bookings} />
          </div>

          {/* Right Column: Bookings and Stats */}
          <div className="flex-1 space-y-10">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div>
                <h1 className="text-4xl font-display font-bold text-slate-900 tracking-tight">Booking History</h1>
                <p className="text-slate-500 mt-2 font-medium">Manage and view all your past and upcoming travels.</p>
              </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
              <StatCard 
                value={stats.booked.toString()} 
                label="Total Bookings" 
                icon={<Calendar className="w-8 h-8 text-blue-600" />} 
                bgColor="bg-blue-50"
              />
              <StatCard 
                value={stats.done.toString()} 
                label="Flights Completed" 
                icon={<CheckCircle2 className="w-8 h-8 text-green-600" />} 
                bgColor="bg-green-50"
              />
              <StatCard 
                value={stats.cancelled.toString()} 
                label="Cancelled" 
                icon={<XCircle className="w-8 h-8 text-red-600" />} 
                bgColor="bg-red-50"
              />
              <StatCard 
                value={`₹${stats.spends.toLocaleString("en-IN")}`} 
                label="Total Investment" 
                icon={<DollarSign className="w-8 h-8 text-amber-600" />} 
                bgColor="bg-amber-50"
              />
            </div>

            {/* Bookings List */}
            <div id="trips" className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-display font-bold text-slate-900 flex items-center gap-3">
                  <Ticket className="w-6 h-6 text-primary" />
                  All Tickets
                </h2>
                <div className="text-sm font-bold text-slate-400 bg-slate-100 px-3 py-1 rounded-full uppercase tracking-widest">
                  {bookings.length} Records
                </div>
              </div>
              
              {bookings.length > 0 ? (
                <div className="grid grid-cols-1 gap-4">
                  {bookings.map((booking) => (
                    <BookingCard 
                      key={booking.id || booking.bookingId} 
                      booking={booking} 
                      onView={async () => {
                        setSelectedBooking(booking);
                        setDetailsLoading(true);
                        try {
                          const { api } = await import("@/lib/api");
                          const details = await api.getPassengersByBooking(booking.bookingId || booking.id);
                          setPassengerDetails(details);
                        } catch (err) {
                          console.error(err);
                        } finally {
                          setDetailsLoading(false);
                        }
                      }}
                    />
                  ))}
                </div>
              ) : (
                <div className="bg-white rounded-[2rem] border border-dashed border-slate-300 p-20 text-center space-y-4">
                  <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto">
                    <Plane className="w-10 h-10 text-slate-300" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-slate-900">No bookings found</h3>
                    <p className="text-slate-500 mt-1 max-w-xs mx-auto">You haven't booked any flights yet. Start your journey today!</p>
                  </div>
                  <button 
                    onClick={() => navigate({ to: "/" })}
                    className="px-8 py-3 bg-primary text-white rounded-2xl font-bold hover:scale-[1.02] transition-transform shadow-lg shadow-primary/20"
                  >
                    Find a Flight
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Ticket Details Modal */}
      {selectedBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 text-slate-900">
          <div 
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300" 
            onClick={() => setSelectedBooking(null)} 
          />
          <div className="bg-white w-full max-w-2xl rounded-[2.5rem] shadow-2xl relative z-10 overflow-hidden animate-in zoom-in-95 slide-in-from-bottom-8 duration-500">
            {/* Modal Header */}
            <div className="bg-[#013565] p-8 text-white relative">
              <button 
                onClick={() => setSelectedBooking(null)}
                className="absolute top-6 right-6 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
              >
                <X className="w-5 h-5 text-white" />
              </button>
              <div className="flex items-center gap-3 opacity-60 text-[10px] font-bold uppercase tracking-[0.2em] mb-2">
                <Ticket className="w-4 h-4" /> E-Ticket Details
              </div>
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h3 className="text-4xl font-display font-bold">{selectedBooking.pnrCode || "N/A"}</h3>
                  <p className="text-white/60 text-sm font-medium mt-1">Booking ID: SB-{selectedBooking.bookingId || selectedBooking.id}</p>
                </div>
                <div className="px-4 py-2 bg-white/10 rounded-xl border border-white/20 text-xs font-bold uppercase tracking-widest">
                  {selectedBooking.status}
                </div>
              </div>
            </div>
 
            {/* Modal Content */}
            <div className="p-8 max-h-[70vh] overflow-y-auto custom-scrollbar space-y-8">
              {/* Flight Summary */}
              <div className="flex items-center justify-between gap-4 p-6 bg-slate-50 rounded-3xl border border-slate-100 relative">
                <div className="text-center sm:text-left">
                  <div className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">{selectedBooking.flight?.origin?.city}</div>
                  <div className="text-3xl font-display font-bold text-slate-900">{selectedBooking.flight?.origin?.iata}</div>
                  <div className="text-[10px] font-bold text-[#013565] mt-1">
                    {selectedBooking.flight?.departure ? new Date(selectedBooking.flight.departure).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : "--:--"}
                  </div>
                </div>
                <div className="flex-1 flex flex-col items-center px-4">
                  <div className="w-full h-px border-t border-dashed border-slate-300 relative">
                    <Plane className="w-4 h-4 text-[#013565] absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-slate-50 px-1" />
                  </div>
                  <div className="text-[10px] font-bold text-slate-400 mt-2 uppercase tracking-widest">
                    {selectedBooking.flight?.durationMinutes ? `${Math.floor(selectedBooking.flight.durationMinutes / 60)}H ${selectedBooking.flight.durationMinutes % 60}M` : "Non-stop"}
                  </div>
                </div>
                <div className="text-center sm:text-right">
                  <div className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">{selectedBooking.flight?.destination?.city}</div>
                  <div className="text-3xl font-display font-bold text-slate-900">{selectedBooking.flight?.destination?.iata}</div>
                  <div className="text-[10px] font-bold text-[#013565] mt-1">
                    {selectedBooking.flight?.arrival ? new Date(selectedBooking.flight.arrival).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : "--:--"}
                  </div>
                </div>
              </div>
 
              {/* Timing and QR Section */}
              <div className="grid sm:grid-cols-[1fr_120px] gap-6">
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 rounded-2xl border border-slate-100 bg-white">
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Booking Time</div>
                      <div className="text-sm font-bold text-slate-900">
                        {new Date(selectedBooking.bookedAt || selectedBooking.createdAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                      </div>
                    </div>
                    <div className="p-4 rounded-2xl border border-slate-100 bg-white">
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Travel Date</div>
                      <div className="text-sm font-bold text-slate-900">
                        {selectedBooking.flight?.departure ? new Date(selectedBooking.flight.departure).toLocaleDateString([], { dateStyle: 'long' }) : "Not Available"}
                      </div>
                    </div>
                  </div>
                  <div className="p-4 rounded-2xl bg-amber-50 border border-amber-100 text-amber-800 text-[11px] font-medium leading-relaxed">
                    <Info className="w-3.5 h-3.5 inline mr-1.5 -mt-0.5" />
                    Please arrive at the airport at least 3 hours before departure for international flights and 2 hours for domestic flights.
                  </div>
                </div>
                <div className="flex flex-col items-center justify-center p-3 rounded-2xl border-2 border-dashed border-slate-200 bg-white group">
                  <img 
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${selectedBooking.pnrCode}`} 
                    alt="QR Code"
                    className="w-20 h-20 opacity-80 group-hover:opacity-100 transition-opacity"
                  />
                  <div className="text-[9px] font-black text-slate-400 uppercase tracking-tighter mt-2">Scan for PNR</div>
                </div>
              </div>
 
              {/* Passengers Section */}
              <div className="space-y-4">
                <h4 className="text-sm font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                  <User2 className="w-4 h-4" /> Passengers
                </h4>
                {detailsLoading ? (
                  <div className="py-10 flex flex-col items-center gap-3">
                    <div className="w-8 h-8 border-2 border-[#013565] border-t-transparent rounded-full animate-spin" />
                    <p className="text-xs font-bold text-slate-400">Fetching passenger manifest...</p>
                  </div>
                ) : passengerDetails.length > 0 ? (
                  <div className="space-y-3">
                    {passengerDetails.map((p, i) => (
                      <div key={i} className="flex items-center justify-between p-4 rounded-2xl border border-slate-100 bg-white shadow-sm">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400 font-bold text-xs">
                            {i + 1}
                          </div>
                          <div>
                            <div className="font-bold text-slate-900">{p.title} {p.firstName} {p.lastName}</div>
                            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{p.passengerType} · {p.nationality}</div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Seat</div>
                          <div className="text-sm font-display font-bold text-[#013565]">{p.seatNumber || "Auto Assigned"}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-slate-400 text-sm font-medium">
                    No passenger info recorded for this booking.
                  </div>
                )}
              </div>
 
              {/* Payment Breakdown */}
              <div className="space-y-4">
                <h4 className="text-sm font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                  <DollarSign className="w-4 h-4" /> Fare Breakdown
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <FareRow label="Base Fare" value={selectedBooking.baseFare} />
                  <FareRow label="Taxes" value={selectedBooking.taxes} />
                  <FareRow label="Baggage" value={selectedBooking.baggageCost} />
                  <FareRow label="Meals" value={selectedBooking.mealCost} />
                </div>
                <div className="p-4 rounded-2xl bg-[#013565] text-white flex items-center justify-between shadow-lg">
                  <span className="font-bold">Total Paid</span>
                  <span className="text-2xl font-display font-bold">₹{selectedBooking.totalFare?.toLocaleString("en-IN")}</span>
                </div>
              </div>
            </div>
            
            <div className="p-8 bg-slate-50 border-t border-slate-100 flex justify-end gap-3 print:hidden">
               <button 
                onClick={() => setSelectedBooking(null)}
                className="px-6 py-3 rounded-2xl border border-slate-200 font-bold text-slate-500 hover:bg-slate-100 transition-colors"
               >
                 Close Details
               </button>
               <button 
                onClick={() => window.print()}
                className="px-6 py-3 rounded-2xl bg-[#013565] text-white font-bold shadow-lg shadow-[#013565]/20 hover:scale-[1.02] transition-transform"
               >
                 Download PDF
               </button>
            </div>
          </div>
        </div>
      )}

      <SiteFooter />
    </div>
  );
}

function StatCard({ value, label, icon, bgColor }: { value: string; label: string; icon: React.ReactNode; bgColor: string }) {
  return (
    <div className="bg-white rounded-3xl border border-slate-200 p-6 flex items-center justify-between shadow-sm hover:shadow-md transition-shadow">
      <div>
        <div className="text-3xl font-display font-bold text-slate-900">{value}</div>
        <div className="text-sm font-medium text-slate-400 mt-1">{label}</div>
      </div>
      <div className={`w-14 h-14 ${bgColor} rounded-2xl flex items-center justify-center`}>
        {icon}
      </div>
    </div>
  );
}
const style = `
  @media print {
    body * { visibility: hidden; }
    .fixed.inset-0, .fixed.inset-0 * { visibility: visible; }
    .fixed.inset-0 { position: absolute; left: 0; top: 0; width: 100%; }
    .print\\:hidden { display: none !important; }
    .bg-slate-900\\/60 { display: none !important; }
    .shadow-2xl { shadow: none !important; }
    .rounded-\\[2\\.5rem\\] { border-radius: 0 !important; border: 1px solid #eee; }
  }
`;

if (typeof document !== "undefined" && !document.getElementById("profile-print-styles")) {
  const el = document.createElement("style");
  el.id = "profile-print-styles";
  el.textContent = style;
  document.head.appendChild(el);
}
function BookingCard({ booking, onView }: { booking: any, onView: () => void }) {
  const { flight, pnrCode, status, totalFare, createdAt } = booking;
  
  const statusColors: any = {
    CONFIRMED: "bg-green-50 text-green-600 border-green-200",
    COMPLETED: "bg-blue-50 text-blue-600 border-blue-200",
    CANCELLED: "bg-red-50 text-red-600 border-red-200",
    PENDING: "bg-amber-50 text-amber-600 border-amber-200",
  };

  return (
    <div className="bg-white rounded-[1.5rem] border border-slate-200 p-5 shadow-sm hover:shadow-md transition-all group">
      <div className="flex flex-col lg:flex-row lg:items-center gap-6">
        {/* Airline Info */}
        <div className="flex items-center gap-4 min-w-[180px]">
          <div className={`w-14 h-14 rounded-2xl ${flight?.airline?.logoColor || 'bg-slate-100'} flex items-center justify-center shrink-0 shadow-sm`}>
            <Plane className="w-7 h-7 text-white" />
          </div>
          <div>
            <div className="text-sm font-bold text-slate-400 uppercase tracking-widest leading-none mb-1.5">
              {flight?.airline?.name || "Airline"}
            </div>
            <div className="text-xs font-bold text-slate-900 flex items-center gap-1">
              <Hash className="w-3 h-3" /> {flight?.flightNumber || "---"}
            </div>
          </div>
        </div>

        {/* Route Info */}
        <div className="flex-1 flex items-center justify-between px-4">
          <div className="text-center sm:text-left">
            <div className="text-2xl font-display font-bold text-slate-900">{flight?.origin?.iata || "---"}</div>
            <div className="text-xs font-bold text-slate-400 mt-0.5">{flight?.origin?.city || "Origin"}</div>
          </div>
          
          <div className="flex-1 flex flex-col items-center px-4 relative">
            <div className="w-full h-px border-t border-dashed border-slate-300 absolute top-1/2 -translate-y-1/2" />
            <Plane className="w-4 h-4 text-slate-300 relative z-10 bg-white px-1" />
            <div className="text-[10px] font-bold text-slate-400 mt-2 tracking-widest uppercase">
              {flight?.durationMinutes ? `${Math.floor(flight.durationMinutes / 60)}H ${flight.durationMinutes % 60}M` : "---"}
            </div>
          </div>

          <div className="text-center sm:text-right">
            <div className="text-2xl font-display font-bold text-slate-900">{flight?.destination?.iata || "---"}</div>
            <div className="text-xs font-bold text-slate-400 mt-0.5">{flight?.destination?.city || "Destination"}</div>
          </div>
        </div>

        {/* Booking Details */}
        <div className="lg:pl-8 lg:border-l border-slate-100 flex flex-wrap items-center gap-6 justify-between lg:justify-end">
          <div className="space-y-1">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">PNR Code</div>
            <div className="text-sm font-display font-bold text-slate-900 bg-slate-50 px-2 py-1 rounded-lg border border-slate-100">
              {pnrCode || "N/A"}
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Fare Paid</div>
            <div className="text-lg font-display font-bold text-slate-900">₹{totalFare?.toLocaleString("en-IN") || "0"}</div>
          </div>

          <div className="space-y-1">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Status</div>
            <div className={`text-[10px] font-bold px-3 py-1 rounded-full border ${statusColors[status] || "bg-slate-50 text-slate-600"}`}>
              {status}
            </div>
          </div>

          <button 
            onClick={onView}
            className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200 grid place-items-center hover:bg-primary hover:text-white hover:border-primary transition-all text-slate-400"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>
      
      {/* Footer Info */}
      <div className="mt-4 pt-4 border-t border-slate-50 flex items-center justify-between text-[10px] font-bold text-slate-400">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> Booked on {new Date(createdAt).toLocaleDateString()}</span>
          {flight?.departure && <span className="flex items-center gap-1"><Info className="w-3 h-3" /> Departs: {new Date(flight.departure).toLocaleString()}</span>}
        </div>
      </div>
    </div>
  );
}
function FareRow({ label, value }: { label: string; value: number }) {
  return (
    <div className="p-3 rounded-xl bg-white border border-slate-100 flex items-center justify-between">
      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{label}</span>
      <span className="text-sm font-bold text-slate-900">₹{value?.toLocaleString("en-IN") || "0"}</span>
    </div>
  );
}
