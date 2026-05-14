import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { readAuth } from "@/lib/auth-store";
import { Shield, ShieldAlert, User, Check, Ban, Trash2, Eye, X, Calendar, Ticket, Building2 } from "lucide-react";

import { api } from "@/lib/api";

export const Route = createFileRoute("/admin/users")({
  component: AdminUsersPage,
});

function AdminUsersPage() {
  const navigate = useNavigate();
  const auth = readAuth();
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState<any | null>(null);
  const [userStats, setUserStats] = useState<{ bookings: number; registeredAt: string; airline?: string } | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  useEffect(() => {
    if (auth?.role !== "ADMIN") {
      navigate({ to: "/staff" }); // Redirect non-admins to the staff overview
      return;
    }

    api.getAllUsers()
      .then(setUsers)
      .finally(() => setLoading(false));
  }, [auth, navigate]);

  if (auth?.role !== "ADMIN") return null;



  const promoteToStaff = async (id: number) => {
    // Functionality removed as per user request
  };

  const demoteToPassenger = async (id: number) => {
    // Functionality removed as per user request
  };

  const removeUser = async (id: number) => {
    if (!confirm("Are you sure you want to permanently delete this user? This action cannot be undone.")) return;
    try {
      await api.deleteUser(id);
      setUsers((cur) => cur.filter((u) => u.userId !== id));
      alert("User removed successfully");
    } catch (err: any) {
      console.error("Delete user error:", err);
      alert(`Failed to remove user: ${err.message}`);
    }
  };

  const viewDetails = async (user: any) => {
    setSelectedUser(user);
    setDetailsLoading(true);
    try {
      const allBookings = await api.getAllBookings();
      const count = allBookings.filter((b: any) => b.userId === user.userId).length;
      setUserStats({
        bookings: count,
        registeredAt: user.createdAt || new Date().toISOString(),
        airline: user.role === "STAFF" ? "Global Operations" : undefined // Placeholder since airline link is not in schema
      });
    } catch (err) {
      console.error("Failed to fetch user details", err);
    } finally {
      setDetailsLoading(false);
    }
  };

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-display font-bold">User Management</h1>
          <p className="text-muted-foreground mt-1">Activate, deactivate, and assign roles to users.</p>
        </div>
      </div>

      <div className="bg-card border border-border rounded-2xl shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/50 border-b border-border">
              <tr>
                <th className="px-6 py-4 font-medium text-muted-foreground">User ID</th>
                <th className="px-6 py-4 font-medium text-muted-foreground">Name</th>
                <th className="px-6 py-4 font-medium text-muted-foreground">Email</th>
                <th className="px-6 py-4 font-medium text-muted-foreground">Role</th>
                <th className="px-6 py-4 font-medium text-muted-foreground text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading && <tr><td colSpan={6} className="px-6 py-8 text-center text-muted-foreground">Loading users...</td></tr>}
              {!loading && users.map((u) => (
                <tr key={u.userId} className="hover:bg-muted/30 transition-colors">
                  <td className="px-6 py-4 text-muted-foreground">#{u.userId}</td>
                  <td className="px-6 py-4 font-medium">{u.name}</td>
                  <td className="px-6 py-4">{u.email}</td>
                  <td className="px-6 py-4">
                    <span className="flex items-center gap-1.5">
                      {u.role === "ADMIN" && <Shield className="w-4 h-4 text-primary" />}
                      {u.role === "STAFF" && <ShieldAlert className="w-4 h-4 text-amber-500" />}
                      {u.role === "PASSENGER" && <User className="w-4 h-4 text-muted-foreground" />}
                      <span className="font-semibold text-xs tracking-wider">{u.role}</span>
                    </span>
                  </td>

                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-2 items-center">
                      <button 
                        onClick={() => viewDetails(u)}
                        className="p-1.5 text-blue-600 hover:bg-blue-500/10 rounded transition-colors" 
                        title="View Details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>

                      {u.role !== "ADMIN" && (
                        <button 
                          onClick={() => removeUser(u.userId)} 
                          className="p-1.5 text-destructive hover:bg-destructive/10 rounded transition-colors" 
                          title="Remove User"
                        >
                          <Trash2 className="w-4 h-4" />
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

      {selectedUser && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-card w-full max-w-md rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-border flex justify-between items-center bg-muted/30">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-display font-bold leading-tight">{selectedUser.name}</h2>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">{selectedUser.role}</p>
                </div>
              </div>
              <button onClick={() => setSelectedUser(null)} className="p-2 hover:bg-muted rounded-full transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-muted/50 border border-border">
                  <div className="flex items-center gap-2 text-muted-foreground text-xs font-semibold uppercase mb-2">
                    <Calendar className="w-3.5 h-3.5 text-primary" />
                    Joined On
                  </div>
                  <div className="font-medium">{new Date(selectedUser.createdAt || Date.now()).toLocaleDateString()}</div>
                </div>
                <div className="p-4 rounded-xl bg-muted/50 border border-border">
                  <div className="flex items-center gap-2 text-muted-foreground text-xs font-semibold uppercase mb-2">
                    <Ticket className="w-3.5 h-3.5 text-emerald-500" />
                    Bookings
                  </div>
                  <div className="font-medium">{detailsLoading ? "..." : userStats?.bookings || 0} Tickets</div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Email Address</label>
                  <div className="flex items-center gap-2 p-3 rounded-lg bg-background border border-border">
                    <div className="text-sm font-medium">{selectedUser.email}</div>
                  </div>
                </div>

                {selectedUser.role === "STAFF" && (
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Affiliated Airline</label>
                    <div className="flex items-center gap-2 p-3 rounded-lg bg-background border border-border">
                      <Building2 className="w-4 h-4 text-blue-500" />
                      <div className="text-sm font-medium">{userStats?.airline}</div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="p-6 bg-muted/30 border-t border-border flex justify-end">
              <button 
                onClick={() => setSelectedUser(null)}
                className="px-6 py-2 bg-primary text-primary-foreground rounded-lg font-semibold hover:opacity-90 transition-opacity"
              >
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
