import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { readAuth } from "@/lib/auth-store";
import { Shield, ShieldAlert, User, Check, Ban } from "lucide-react";

import { api } from "@/lib/api";

export const Route = createFileRoute("/staff/users")({
  component: AdminUsersPage,
});

function AdminUsersPage() {
  const navigate = useNavigate();
  const auth = readAuth();
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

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

  const toggleActive = (id: number) => {
    setUsers((cur) => cur.map((u) => u.id === id ? { ...u, active: !u.active } : u));
  };

  const promoteToStaff = (id: number) => {
    setUsers((cur) => cur.map((u) => u.id === id ? { ...u, role: "STAFF" } : u));
  };

  const demoteToPassenger = (id: number) => {
    setUsers((cur) => cur.map((u) => u.id === id ? { ...u, role: "PASSENGER" } : u));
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
                <th className="px-6 py-4 font-medium text-muted-foreground">Status</th>
                <th className="px-6 py-4 font-medium text-muted-foreground text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading && <tr><td colSpan={6} className="px-6 py-8 text-center text-muted-foreground">Loading users...</td></tr>}
              {!loading && users.map((u) => (
                <tr key={u.id} className="hover:bg-muted/30 transition-colors">
                  <td className="px-6 py-4 text-muted-foreground">#{u.id}</td>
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
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${u.active ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' : 'bg-muted text-muted-foreground border-border'}`}>
                      {u.active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-2 items-center">
                      {u.role !== "ADMIN" && (
                        <>
                          <button 
                            onClick={() => toggleActive(u.id)}
                            className="text-xs px-2.5 py-1.5 rounded bg-muted hover:bg-muted/80 text-foreground border border-border"
                          >
                            {u.active ? "Deactivate" : "Activate"}
                          </button>
                          
                          {u.role === "PASSENGER" ? (
                            <button onClick={() => promoteToStaff(u.id)} className="text-xs px-2.5 py-1.5 rounded bg-primary text-primary-foreground">
                              Make Staff
                            </button>
                          ) : (
                            <button onClick={() => demoteToPassenger(u.id)} className="text-xs px-2.5 py-1.5 rounded bg-destructive text-destructive-foreground">
                              Remove Staff
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
