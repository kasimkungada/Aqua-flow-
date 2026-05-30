import { NavLink, useNavigate, Link } from "react-router-dom";
import {
  LayoutDashboard, Users, ClipboardList, Truck, Wallet, Package, UserRound,
  LogOut, Droplets, Menu, X, BarChart3, Settings, Home, Crown,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useBusiness } from "../context/BusinessContext";
import { api } from "../lib/api";
import { Button } from "./ui/button";

const NAV = [
  { to: "/dashboard", label: "Dashboard", hindi: "डैशबोर्ड", icon: LayoutDashboard, testId: "nav-dashboard" },
  { to: "/orders", label: "Orders", hindi: "ऑर्डर", icon: ClipboardList, testId: "nav-orders" },
  { to: "/customers", label: "Customers", hindi: "ग्राहक", icon: Users, testId: "nav-customers" },
  { to: "/deliveries", label: "Deliveries", hindi: "वितरण", icon: Truck, testId: "nav-deliveries" },
  { to: "/delivery-boys", label: "Delivery Staff", hindi: "डिलीवरी वाले", icon: UserRound, testId: "nav-delivery-boys" },
  { to: "/payments", label: "Payments", hindi: "खाता", icon: Wallet, testId: "nav-payments" },
  { to: "/inventory", label: "Inventory", hindi: "स्टॉक", icon: Package, testId: "nav-inventory" },
  { to: "/reports", label: "Reports", hindi: "रिपोर्ट", icon: BarChart3, testId: "nav-reports" },
  { to: "/settings", label: "Business Settings", hindi: "सेटिंग्स", icon: Settings, testId: "nav-settings" },
];

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const { business } = useBusiness();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const [bizMeta, setBizMeta] = useState(null);

  useEffect(() => {
    api.get("/auth/my-business").then((r) => setBizMeta(r.data)).catch(() => {});
  }, []);

  const brandName = business?.business_name || "AquaFlow";
  const brandLogo = business?.logo_data_url;
  const planLabel = bizMeta?.plan_label || "Free";

  const handleLogout = async () => {
    await logout();
    nav("/login");
  };

  const SidebarContent = () => (
    <>
      <div className="h-16 flex items-center gap-2 px-5 border-b border-slate-200">
        <div className="h-10 w-10 rounded-xl bg-sky-600 text-white flex items-center justify-center shadow-sm overflow-hidden">
          {brandLogo ? (
            <img src={brandLogo} alt="logo" className="h-full w-full object-cover" />
          ) : (
            <Droplets className="h-5 w-5" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="font-heading font-bold text-slate-900 leading-tight truncate" data-testid="brand-name">{brandName}</div>
          <div className="flex items-center gap-1 text-[11px] text-slate-500" data-testid="plan-badge">
            <Crown className="h-3 w-3 text-amber-500" />
            <span className="font-semibold text-slate-700">{planLabel}</span>
            <span className="text-slate-400">plan</span>
          </div>
        </div>
      </div>

      {/* Simple Mode toggle button */}
      <div className="p-3 border-b border-slate-200">
        <Link to="/" onClick={() => setOpen(false)} data-testid="simple-mode-link">
          <Button
            variant="outline"
            className="w-full justify-start gap-2 border-2 border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-800 font-semibold"
          >
            <Home className="h-4 w-4" /> Simple Mode
          </Button>
        </Link>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/dashboard"}
            onClick={() => setOpen(false)}
            data-testid={item.testId}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? "bg-sky-50 text-sky-700"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`
            }
          >
            <item.icon className="h-[18px] w-[18px]" />
            <span>{item.label}</span>
            <span className="ml-auto text-[11px] text-slate-400">{item.hindi}</span>
          </NavLink>
        ))}
      </nav>
      <div className="p-3 border-t border-slate-200">
        <div className="flex items-center gap-3 px-3 py-2">
          <div className="h-9 w-9 rounded-full bg-slate-900 text-white flex items-center justify-center text-sm font-semibold">
            {(user?.name || "A").charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-semibold text-slate-900 truncate">{user?.name || "Admin"}</div>
            <div className="text-xs text-slate-500 truncate">{user?.email}</div>
          </div>
        </div>
        <Button
          variant="outline"
          className="w-full mt-2 gap-2"
          onClick={handleLogout}
          data-testid="logout-button"
        >
          <LogOut className="h-4 w-4" /> Logout
        </Button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen water-gradient">
      {/* Sidebar (desktop) */}
      <aside className="hidden lg:flex fixed top-0 left-0 bottom-0 w-64 bg-white border-r border-slate-200 flex-col z-30">
        <SidebarContent />
      </aside>

      {/* Mobile top bar */}
      <div className="lg:hidden sticky top-0 z-40 h-14 bg-white/90 backdrop-blur border-b border-slate-200 flex items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-sky-600 text-white flex items-center justify-center overflow-hidden">
            {brandLogo ? <img src={brandLogo} alt="logo" className="h-full w-full object-cover" /> : <Droplets className="h-4 w-4" />}
          </div>
          <span className="font-heading font-bold truncate max-w-[180px]">{brandName}</span>
        </div>
        <Button variant="ghost" size="sm" onClick={() => setOpen(true)} data-testid="open-sidebar-button">
          <Menu className="h-5 w-5" />
        </Button>
      </div>

      {/* Mobile drawer */}
      {open && (
        <div className="lg:hidden fixed inset-0 z-50" role="dialog">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setOpen(false)} />
          <div className="absolute top-0 left-0 bottom-0 w-72 bg-white flex flex-col shadow-xl">
            <div className="flex justify-end p-2">
              <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
                <X className="h-5 w-5" />
              </Button>
            </div>
            <SidebarContent />
          </div>
        </div>
      )}

      <main className="lg:pl-64">
        <div className="px-4 sm:px-6 lg:px-10 py-6 lg:py-10 max-w-7xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
