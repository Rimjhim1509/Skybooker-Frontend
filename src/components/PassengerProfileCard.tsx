import { useState } from "react";
import { Edit2, MessageSquare, Bell, Plane } from "lucide-react";
import type { AuthSession } from "@/lib/types";
import { formatTime } from "@/lib/format";

interface PassengerProfileCardProps {
  user: AuthSession | null;
  bookings: any[];
}

export function PassengerProfileCard({ user, bookings }: PassengerProfileCardProps) {
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");
  const [isDark, setIsDark] = useState(false);

  // Split bookings
  const now = new Date();
  const upcomingBookings = bookings.filter((b) => b.flight?.departure && new Date(b.flight.departure) >= now);
  const pastBookings = bookings.filter((b) => b.flight?.departure && new Date(b.flight.departure) < now);

  const displayBookings = tab === "upcoming" ? upcomingBookings : pastBookings;

  if (!user) return null;

  return (
    <div className={`w-full max-w-sm rounded-[2.5rem] p-6 shadow-2xl border border-slate-100 ${isDark ? "bg-slate-900 text-white" : "bg-white text-slate-900"} transition-colors duration-300`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <h2 className="text-lg font-bold">Passenger Info</h2>
        <div className="flex items-center gap-3">
          <button className="w-10 h-10 rounded-full border border-slate-200 grid place-items-center hover:bg-slate-50 transition-colors">
            <MessageSquare className="w-4 h-4 text-slate-500" />
          </button>
          <button className="w-10 h-10 rounded-full border border-slate-200 grid place-items-center hover:bg-slate-50 transition-colors">
            <Bell className="w-4 h-4 text-slate-500" />
          </button>
        </div>
      </div>

      {/* Profile Info */}
      <div className="flex flex-col items-center text-center relative">
        <div className="w-28 h-28 rounded-full overflow-hidden mb-4 bg-slate-100 p-1 border-4 border-white shadow-lg">
          <img 
            src={user.pictureUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=random`} 
            alt={user.name} 
            className="w-full h-full object-cover rounded-full"
          />
        </div>
        
        <button className="absolute top-1/2 right-8 p-2 rounded-full bg-slate-50 hover:bg-slate-100 text-slate-600 transition-colors shadow-sm">
          <Edit2 className="w-4 h-4" />
        </button>

        <h3 className="text-2xl font-bold">{user.name}</h3>
        <p className="text-slate-500 mt-1 font-medium">+91 982 602 9995</p>

        {/* Theme Toggle */}
        <div className="mt-4 bg-slate-100 rounded-full p-1 flex items-center shadow-inner cursor-pointer" onClick={() => setIsDark(!isDark)}>
          <div className="flex items-center gap-2 px-4 py-1.5 relative">
            <div className={`absolute inset-y-1 ${isDark ? "right-1" : "left-1"} w-[calc(50%-4px)] bg-white rounded-full shadow-sm transition-all duration-300`} />
            <span className={`text-sm font-bold z-10 ${!isDark ? "text-slate-900" : "text-slate-400"}`}>Light</span>
            <span className={`text-sm font-bold z-10 ${isDark ? "text-slate-900" : "text-slate-400"}`}>Dark</span>
          </div>
        </div>
      </div>

      {/* Details */}
      <div className="mt-8 space-y-4 text-sm font-medium">
        <div className="flex justify-between items-center py-2 border-b border-slate-100/10">
          <span className="text-slate-400">Location</span>
          <span>New York</span>
        </div>
        <div className="flex justify-between items-center py-2 border-b border-slate-100/10">
          <span className="text-slate-400">Email</span>
          <span>{user.email}</span>
        </div>
        <div className="flex justify-between items-center py-2 border-b border-slate-100/10">
          <span className="text-slate-400">D.O.B</span>
          <span>Jan 1, 1980</span>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="mt-8">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold">Recent Activity</h3>
          <button className="text-blue-500 text-sm font-bold hover:underline">View All</button>
        </div>

        <div className="bg-slate-50 rounded-3xl p-2">
          {/* Tabs */}
          <div className="flex gap-2 mb-4">
            <button 
              onClick={() => setTab("upcoming")}
              className={`flex-1 py-2 rounded-2xl text-sm font-bold transition-colors ${tab === "upcoming" ? "bg-[#013565] text-white shadow-md" : "bg-transparent text-slate-500 hover:bg-slate-200"}`}
            >
              Upcoming Flights
            </button>
            <button 
              onClick={() => setTab("past")}
              className={`flex-1 py-2 rounded-2xl text-sm font-bold transition-colors ${tab === "past" ? "bg-[#013565] text-white shadow-md" : "bg-transparent text-slate-500 hover:bg-slate-200"}`}
            >
              Past Flights
            </button>
          </div>

          {/* List */}
          <div className="space-y-4 px-2 pb-2">
            {displayBookings.length === 0 ? (
              <p className="text-center text-xs text-slate-400 py-4">No flights found.</p>
            ) : (
              displayBookings.slice(0, 3).map((booking, idx) => (
                <div key={booking.id || idx} className="border-b border-slate-200 last:border-0 pb-3 last:pb-0">
                  <div className="text-[11px] font-bold text-slate-500 mb-1">
                    {new Date(booking.flight?.departure).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-bold text-slate-900 text-lg leading-none">{booking.flight?.origin?.iata}</div>
                      <div className="text-blue-500 text-xs font-bold mt-1">{formatTime(booking.flight?.departure)}</div>
                    </div>
                    <div className="flex-1 flex items-center justify-center gap-1 px-2 text-slate-400">
                      <div className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                      <div className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                      <Plane className="w-4 h-4 text-slate-600 mx-1" />
                      <div className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                      <div className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-slate-900 text-lg leading-none">{booking.flight?.destination?.iata}</div>
                      <div className="text-blue-500 text-xs font-bold mt-1">{formatTime(booking.flight?.arrival)}</div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
