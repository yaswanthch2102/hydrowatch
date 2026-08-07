import { signOut } from "firebase/auth";
import {
  BarChart2,
  Bell,
  Cpu,
  Download,
  Droplets,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Sun,
  TrendingUp,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { auth } from "../firebase.js";
import { useFirebaseData } from "../hooks/useFirebaseData";
import { useTheme } from "../hooks/useTheme";
import { exportCSV } from "../utils/csv";

const NAV_ITEMS = [
  {
    to: "/dashboard",
    icon: LayoutDashboard,
    label: "Dashboard",
    ocid: "nav.dashboard_link",
  },
  {
    to: "/measurements",
    icon: BarChart2,
    label: "Measurements",
    ocid: "nav.measurements_link",
  },
  {
    to: "/predictions",
    icon: TrendingUp,
    label: "Predictions",
    ocid: "nav.predictions_link",
  },
  { to: "/alarms", icon: Bell, label: "Alarms", ocid: "nav.alarms_link" },
  { to: "/devices", icon: Cpu, label: "Devices", ocid: "nav.devices_link" },
];

function LiveClock() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  const date = now.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const time = now.toLocaleTimeString("en-US", { hour12: false });
  return (
    <span className="text-gray-400 text-xs font-mono">
      {date} | {time}
    </span>
  );
}

export function AppLayout() {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { data, latestEntry } = useFirebaseData(currentUser?.uid ?? null);
  const { isDark, toggle } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isOnline = latestEntry
    ? Date.now() - latestEntry.timestamp < 60_000
    : false;

  async function handleLogout() {
    await signOut(auth);
    navigate("/login");
  }

  function closeSidebar() {
    setSidebarOpen(false);
  }

  return (
    <div className="flex h-screen bg-[#0B0C10] overflow-hidden">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-20 lg:hidden"
          onClick={closeSidebar}
          onKeyDown={(e) => e.key === "Escape" && closeSidebar()}
          role="button"
          tabIndex={0}
          aria-label="Close sidebar"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-30 w-64 bg-[#13141C] border-r border-gray-800 flex flex-col transition-transform duration-300 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="flex items-center gap-3 px-6 py-5 border-b border-gray-800">
          <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-cyan-500/15 border border-cyan-500/30">
            <Droplets className="w-5 h-5 text-cyan-400" />
          </div>
          <div>
            <h1 className="text-white font-bold text-base leading-none">
              HydroWatch
            </h1>
            <p className="text-gray-600 text-xs mt-0.5">
              Water Quality Monitor
            </p>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {NAV_ITEMS.map(({ to, icon: Icon, label, ocid }) => (
            <NavLink
              key={to}
              to={to}
              data-ocid={ocid}
              onClick={closeSidebar}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? "bg-cyan-500/15 text-cyan-400 border border-cyan-500/20"
                    : "text-gray-400 hover:text-gray-200 hover:bg-white/5"
                }`
              }
            >
              <Icon className="w-5 h-5" />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="px-3 py-4 border-t border-gray-800">
          <button
            type="button"
            data-ocid="nav.logout_button"
            onClick={handleLogout}
            className="flex items-center gap-3 px-3 py-2.5 w-full rounded-lg text-sm font-medium text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition-all"
          >
            <LogOut className="w-5 h-5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="bg-[#13141C] border-b border-gray-800 px-4 lg:px-6 py-3 flex items-center gap-3">
          <button
            type="button"
            className="lg:hidden text-gray-400 hover:text-white p-1"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open sidebar"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="items-center gap-2 hidden lg:flex">
            <Droplets className="w-4 h-4 text-cyan-400" />
            <span className="text-white font-semibold text-sm">HydroWatch</span>
          </div>

          <div className="flex-1" />

          <LiveClock />

          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0B0C10] border border-gray-800">
            <div
              className={`w-2 h-2 rounded-full ${isOnline ? "bg-green-400 shadow-[0_0_6px_#4ade80]" : "bg-red-500"}`}
            />
            <span
              className={`text-xs font-medium ${isOnline ? "text-green-400" : "text-red-400"}`}
            >
              {isOnline ? "Online" : "Offline"} (ESP32)
            </span>
          </div>

          <button
            type="button"
            data-ocid="header.export_button"
            onClick={() => exportCSV(data)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1E1E2D] border border-gray-700 text-gray-300 hover:text-white hover:border-gray-600 text-xs font-medium transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Export CSV</span>
          </button>

          <button
            type="button"
            data-ocid="header.theme_toggle"
            onClick={toggle}
            className="p-2 rounded-lg bg-[#1E1E2D] border border-gray-700 text-gray-400 hover:text-white hover:border-gray-600 transition-all"
            aria-label="Toggle theme"
          >
            {isDark ? (
              <Sun className="w-4 h-4" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>

          {sidebarOpen && (
            <button
              type="button"
              className="lg:hidden text-gray-400 p-1"
              onClick={closeSidebar}
              aria-label="Close sidebar"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </header>

        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          <Outlet context={{ data, latestEntry }} />
        </main>
      </div>
    </div>
  );
}
