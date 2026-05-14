import { createFileRoute, Outlet, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { readAuth, clearAuth } from "@/lib/auth-store";
import { 
  LayoutDashboard, 
  Plane, 
  Users, 
  MessageSquare,
  Wallet,
  Briefcase,
  Bot,
  HeadphonesIcon,
  Settings2,
  LogOut,
  CalendarDays
} from "lucide-react";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "Dashboard — SkyBooker" }] }),
  component: AdminLayout,
});

function AdminLayout() {
  const navigate = useNavigate();
  const auth = readAuth();

  useEffect(() => {
    if (!auth || auth.role !== "ADMIN") {
      navigate({ to: "/login" });
    }
  }, [auth, navigate]);

  if (!auth || auth.role !== "ADMIN") {
    return null;
  }

  const handleLogout = () => {
    clearAuth();
    navigate({ to: "/login" });
  };

  return (
    <div className="min-h-screen bg-muted/20 flex flex-col md:flex-row font-sans">
      {/* Sidebar - Matching Image 1 (Dark Blue Theme) */}
      <aside className="w-full md:w-64 bg-[#013565] text-white flex flex-col md:min-h-screen sticky top-0 shadow-xl overflow-y-auto hidden-scrollbar">
        {/* Logo Section */}
        <div className="p-8 flex flex-col items-center justify-center">
          <div className="flex items-center gap-2 text-white">
            <svg viewBox="0 0 100 100" className="w-12 h-12 fill-current" xmlns="http://www.w3.org/2000/svg">
              <path d="M20,80 Q40,80 50,50 T90,20 Q60,30 50,60 T20,80 Z" />
            </svg>
            <div className="flex flex-col">
              <h1 className="text-2xl font-bold tracking-wide leading-none border-b-2 border-white pb-1">Admin</h1>
            </div>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-4 space-y-2 mt-2">
          <SidebarLink to="/admin" icon={<LayoutDashboard className="w-5 h-5" />} label="System Overview" exact />
          <SidebarLink to="/admin/users" icon={<Users className="w-5 h-5" />} label="Manage Staff & Users" />
          <SidebarLink to="/admin/settings" icon={<Settings2 className="w-5 h-5" />} label="System Settings" />
        </nav>

        {/* Bottom Actions */}
        <div className="p-4 mt-8 space-y-2">
          <SidebarLink to="/admin/support" icon={<HeadphonesIcon className="w-5 h-5" />} label="Admin Support" />
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-4 px-4 py-3 rounded-xl text-sm font-medium text-white/80 hover:text-white hover:bg-white/10 transition-all duration-200"
          >
            <LogOut className="w-5 h-5" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-x-hidden">
        <Outlet />
      </main>
    </div>
  );
}

function SidebarLink({ to, icon, label, exact }: { to: string; icon: React.ReactNode; label: string; exact?: boolean }) {
  return (
    <Link
      to={to}
      activeOptions={{ exact }}
      className="flex items-center gap-4 px-4 py-3 rounded-xl text-sm font-medium text-white/80 hover:text-white hover:bg-white/10 transition-all duration-200 [&.active]:bg-[#0d1624] [&.active]:text-white [&.active]:shadow-inner"
      activeProps={{ className: "active" }}
    >
      {icon}
      {label}
    </Link>
  );
}
