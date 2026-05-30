import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Truck, Plus, BookOpen, BarChart3, Droplets, LogOut, Settings,
  ChevronRight, Crown, AlertTriangle, IndianRupee, MessageSquare,
} from "lucide-react";
import { api, inr } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { useBusiness } from "../context/BusinessContext";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";

const BIG_BUTTONS = [
  {
    to: "/deliveries",
    title: "Aaj Ki Delivery",
    sub: "आज की डिलीवरी",
    desc: "Dekho aur deliver karo",
    icon: Truck,
    bg: "bg-emerald-600 hover:bg-emerald-700",
    ring: "ring-emerald-300",
    testId: "big-btn-deliveries",
  },
  {
    to: "/orders?new=1",
    title: "Naya Order",
    sub: "नया ऑर्डर",
    desc: "Customer ko jar do",
    icon: Plus,
    bg: "bg-sky-600 hover:bg-sky-700",
    ring: "ring-sky-300",
    testId: "big-btn-new-order",
  },
  {
    to: "/customers",
    title: "Khata Dekho",
    sub: "खाता देखो",
    desc: "Sab grahak aur baaki",
    icon: BookOpen,
    bg: "bg-amber-500 hover:bg-amber-600",
    ring: "ring-amber-300",
    testId: "big-btn-khata",
  },
  {
    to: "/reports",
    title: "Report Dekho",
    sub: "रिपोर्ट देखो",
    desc: "Kamai aur bills",
    icon: BarChart3,
    bg: "bg-rose-500 hover:bg-rose-600",
    ring: "ring-rose-300",
    testId: "big-btn-reports",
  },
];

export default function SimpleHome() {
  const { user, logout } = useAuth();
  const { business } = useBusiness();
  const nav = useNavigate();
  const [stats, setStats] = useState(null);
  const [bizMeta, setBizMeta] = useState(null);

  useEffect(() => {
    Promise.all([
      api.get("/dashboard/stats").catch(() => null),
      api.get("/auth/my-business").catch(() => null),
    ]).then(([s, b]) => {
      if (s) setStats(s.data);
      if (b) setBizMeta(b.data);
    });
  }, []);

  const brandName = business?.business_name || "AquaFlow";
  const planLabel = bizMeta?.plan_label || "Free";
  const overLimit = !!bizMeta?.over_limit;
  const nearLimit = !!bizMeta?.near_limit;

  return (
    <div className="min-h-screen bg-white" data-testid="simple-home-page">
      {/* Header */}
      <header className="bg-sky-600 text-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-2xl bg-white text-sky-600 flex items-center justify-center shadow">
              <Droplets className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <div className="font-heading font-bold text-xl leading-tight truncate max-w-[200px]">{brandName}</div>
              <div className="text-xs uppercase tracking-wider text-sky-100">Namaste, {user?.name || "Bhai"}</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/15 text-white text-xs font-semibold border border-white/20" data-testid="plan-badge">
              <Crown className="h-3 w-3" /> {planLabel}
            </span>
            <Link to="/dashboard" data-testid="advance-mode-link">
              <Button variant="outline" size="sm" className="bg-white/10 border-white/20 text-white hover:bg-white/20 hover:text-white">
                Advance Mode <ChevronRight className="h-4 w-4 ml-0.5" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Live snapshot strip */}
        {stats && (
          <div className="grid grid-cols-3 gap-2 sm:gap-3" data-testid="snapshot-strip">
            <Card className="p-3 sm:p-4 text-center border-emerald-200 bg-emerald-50">
              <div className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-emerald-700">Aaj Baaki</div>
              <div className="text-2xl sm:text-3xl font-heading font-extrabold text-emerald-900 mt-1 tabular-nums" data-testid="stat-pending">
                {stats.pending_deliveries}
              </div>
              <div className="text-[10px] text-emerald-700/80">Pending Deliveries</div>
            </Card>
            <Card className="p-3 sm:p-4 text-center border-amber-200 bg-amber-50">
              <div className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-amber-700">Bakaya</div>
              <div className="text-2xl sm:text-3xl font-heading font-extrabold text-amber-900 mt-1 tabular-nums" data-testid="stat-dues">
                {inr(stats.outstanding_dues)}
              </div>
              <div className="text-[10px] text-amber-700/80">Outstanding Dues</div>
            </Card>
            <Card className="p-3 sm:p-4 text-center border-sky-200 bg-sky-50">
              <div className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-sky-700">Mahina</div>
              <div className="text-2xl sm:text-3xl font-heading font-extrabold text-sky-900 mt-1 tabular-nums" data-testid="stat-revenue">
                {inr(stats.monthly_revenue)}
              </div>
              <div className="text-[10px] text-sky-700/80">Monthly Revenue</div>
            </Card>
          </div>
        )}

        {/* Plan limit warning */}
        {(overLimit || nearLimit) && (
          <div
            className={`flex items-center gap-3 rounded-xl border px-4 py-3 ${
              overLimit
                ? "bg-rose-50 border-rose-300 text-rose-900"
                : "bg-amber-50 border-amber-300 text-amber-900"
            }`}
            data-testid="plan-limit-warning"
          >
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <div className="flex-1 text-sm">
              <div className="font-bold">
                {overLimit ? "Plan limit reached!" : "Plan limit nearing!"}
              </div>
              <div className="text-xs">
                {bizMeta?.customer_count} / {bizMeta?.customer_limit} customers used on {planLabel} plan.
              </div>
            </div>
          </div>
        )}

        {/* 4 BIG colorful buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4" data-testid="big-buttons-grid">
          {BIG_BUTTONS.map((b) => (
            <Link key={b.to} to={b.to} data-testid={b.testId} className="group">
              <button
                className={`w-full h-40 sm:h-44 rounded-2xl text-white ${b.bg} shadow-lg active:scale-[0.98] transition-transform ring-4 ring-transparent focus:outline-none focus:${b.ring} focus:ring-offset-2`}
              >
                <div className="h-full flex flex-col items-center justify-center px-6 text-center">
                  <div className="h-14 w-14 rounded-2xl bg-white/20 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                    <b.icon className="h-8 w-8" strokeWidth={2.5} />
                  </div>
                  <div className="text-2xl sm:text-3xl font-heading font-extrabold leading-tight">{b.title}</div>
                  <div className="text-base font-semibold opacity-90 mt-0.5">{b.sub}</div>
                  <div className="text-xs opacity-80 mt-1">{b.desc}</div>
                </div>
              </button>
            </Link>
          ))}
        </div>

        {/* Quick actions row */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <Link to="/bulk-whatsapp?mode=reminders" data-testid="quick-whatsapp">
            <Button variant="outline" className="w-full h-14 text-base font-bold border-2 border-emerald-300 text-emerald-800 bg-emerald-50 hover:bg-emerald-100">
              <MessageSquare className="h-5 w-5 mr-2" /> WhatsApp Bhejo
            </Button>
          </Link>
          <Link to="/payments" data-testid="quick-payments">
            <Button variant="outline" className="w-full h-14 text-base font-bold border-2 border-rose-300 text-rose-800 bg-rose-50 hover:bg-rose-100">
              <IndianRupee className="h-5 w-5 mr-2" /> Paise Recorded
            </Button>
          </Link>
          <Link to="/settings" data-testid="quick-settings">
            <Button variant="outline" className="w-full h-14 text-base font-bold border-2 border-slate-300 text-slate-800 bg-slate-50 hover:bg-slate-100">
              <Settings className="h-5 w-5 mr-2" /> Setting
            </Button>
          </Link>
        </div>

        {/* Logout */}
        <div className="pt-2 flex justify-center">
          <Button
            variant="ghost"
            className="text-slate-500 hover:text-rose-600"
            onClick={async () => { await logout(); nav("/login"); }}
            data-testid="simple-logout-button"
          >
            <LogOut className="h-4 w-4 mr-2" /> Logout
          </Button>
        </div>
      </main>
    </div>
  );
}
