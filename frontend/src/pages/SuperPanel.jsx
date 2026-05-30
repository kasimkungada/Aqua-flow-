import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Building2, Users, TrendingUp, IndianRupee, LogOut, Crown,
  Search, ChevronDown, Trash2, AlertTriangle, Droplets, RefreshCw,
} from "lucide-react";
import { api, inr, formatApiError } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { Card } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem,
} from "../components/ui/dropdown-menu";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "../components/ui/alert-dialog";
import { toast } from "sonner";

const PLAN_COLORS = {
  free: "bg-slate-100 text-slate-700 border-slate-300",
  basic: "bg-sky-100 text-sky-800 border-sky-300",
  pro: "bg-amber-100 text-amber-800 border-amber-300",
};

function StatTile({ icon: Icon, label, value, tone, testId }) {
  return (
    <Card data-testid={testId} className="p-5 bg-white border-slate-200 rounded-xl shadow-sm">
      <div className="flex items-start justify-between">
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</div>
        <div className={`h-9 w-9 rounded-xl flex items-center justify-center ${tone}`}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <div className="mt-3 text-2xl font-heading font-bold text-slate-900 tabular-nums">{value}</div>
    </Card>
  );
}

export default function SuperPanel() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [stats, setStats] = useState(null);
  const [businesses, setBusinesses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const [s, b] = await Promise.all([
        api.get("/super/stats"),
        api.get("/super/businesses"),
      ]);
      setStats(s.data);
      setBusinesses(b.data);
    } catch (e) {
      toast.error(formatApiError(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const changePlan = async (id, plan) => {
    try {
      await api.patch(`/super/businesses/${id}/plan`, { plan });
      toast.success(`Plan updated to ${plan.toUpperCase()}`);
      load();
    } catch (e) {
      toast.error(formatApiError(e));
    }
  };

  const toggleActive = async (id, active) => {
    try {
      await api.patch(`/super/businesses/${id}/active`, { active });
      toast.success(active ? "Business activated" : "Business suspended");
      load();
    } catch (e) {
      toast.error(formatApiError(e));
    }
  };

  const remove = async (id) => {
    try {
      await api.delete(`/super/businesses/${id}`);
      toast.success("Business deleted");
      load();
    } catch (e) {
      toast.error(formatApiError(e));
    }
  };

  const filtered = businesses.filter((b) => {
    if (!q.trim()) return true;
    const t = q.toLowerCase();
    return (
      (b.name || "").toLowerCase().includes(t) ||
      (b.owner_email || "").toLowerCase().includes(t) ||
      (b.city || "").toLowerCase().includes(t) ||
      (b.phone || "").toLowerCase().includes(t)
    );
  });

  return (
    <div className="min-h-screen bg-slate-50" data-testid="super-panel-page">
      {/* Header */}
      <header className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white sticky top-0 z-30 border-b border-slate-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-amber-500 text-slate-900 flex items-center justify-center">
              <Crown className="h-5 w-5" />
            </div>
            <div>
              <div className="font-heading font-bold text-lg leading-tight">Super Admin</div>
              <div className="text-[11px] uppercase tracking-wider text-slate-400">AquaFlow SaaS Console</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="hidden sm:block text-right">
              <div className="text-sm font-semibold">{user?.name}</div>
              <div className="text-xs text-slate-400">{user?.email}</div>
            </div>
            <Button
              variant="outline"
              className="bg-transparent border-slate-700 text-slate-200 hover:bg-slate-800"
              onClick={async () => { await logout(); nav("/login"); }}
              data-testid="super-logout-button"
            >
              <LogOut className="h-4 w-4 mr-1" /> Logout
            </Button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-8 space-y-8">
        {/* Platform stats */}
        {stats && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <StatTile testId="stat-biz-total" icon={Building2} label="Businesses" value={stats.businesses_total} tone="bg-sky-50 text-sky-700" />
            <StatTile testId="stat-biz-active" icon={TrendingUp} label="Active" value={stats.businesses_active} tone="bg-emerald-50 text-emerald-700" />
            <StatTile testId="stat-biz-pro" icon={Crown} label="Pro" value={stats.by_plan.pro} tone="bg-amber-50 text-amber-700" />
            <StatTile testId="stat-biz-basic" icon={Crown} label="Basic" value={stats.by_plan.basic} tone="bg-sky-50 text-sky-700" />
            <StatTile testId="stat-customers" icon={Users} label="Customers" value={stats.total_customers} tone="bg-indigo-50 text-indigo-700" />
            <StatTile testId="stat-revenue" icon={IndianRupee} label="GMV" value={inr(stats.total_revenue)} tone="bg-rose-50 text-rose-700" />
          </div>
        )}

        {/* Businesses table */}
        <Card className="bg-white border-slate-200 rounded-xl shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex-1">
              <div className="font-heading font-semibold text-slate-900">Registered Businesses</div>
              <div className="text-xs text-slate-500">Manage tenants, plans & subscriptions</div>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <Input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search by name, email, city…"
                  className="pl-9 h-10 w-72"
                  data-testid="super-search-input"
                />
              </div>
              <Button variant="outline" onClick={load} data-testid="super-refresh-button">
                <RefreshCw className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm" data-testid="super-businesses-table">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="text-left px-5 py-3 font-semibold">Business</th>
                  <th className="text-left px-5 py-3 font-semibold">Owner</th>
                  <th className="text-left px-5 py-3 font-semibold">City</th>
                  <th className="text-left px-5 py-3 font-semibold">Plan</th>
                  <th className="text-left px-5 py-3 font-semibold">Usage</th>
                  <th className="text-left px-5 py-3 font-semibold">Revenue</th>
                  <th className="text-left px-5 py-3 font-semibold">Status</th>
                  <th className="text-right px-5 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading && (
                  <tr>
                    <td colSpan={8} className="px-5 py-10 text-center text-slate-500" data-testid="super-loading">
                      Loading…
                    </td>
                  </tr>
                )}
                {!loading && filtered.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-5 py-10 text-center text-slate-500">
                      No businesses found.
                    </td>
                  </tr>
                )}
                {!loading && filtered.map((b) => {
                  const usagePct = b.customer_limit > 0
                    ? Math.min(100, Math.round((b.customer_count / b.customer_limit) * 100))
                    : 0;
                  return (
                    <tr key={b.id} className="border-t border-slate-100 hover:bg-slate-50/60" data-testid={`super-biz-row-${b.id}`}>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          <div className="h-9 w-9 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center">
                            <Droplets className="h-4 w-4" />
                          </div>
                          <div>
                            <div className="font-semibold text-slate-900">{b.name}</div>
                            <div className="text-xs text-slate-500">{b.phone || "—"}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        <div className="text-slate-900">{b.owner_name || "—"}</div>
                        <div className="text-xs text-slate-500">{b.owner_email}</div>
                      </td>
                      <td className="px-5 py-3 text-slate-700">{b.city || "—"}</td>
                      <td className="px-5 py-3">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-xs font-semibold ${PLAN_COLORS[b.plan] || PLAN_COLORS.free}`}
                              data-testid={`plan-trigger-${b.id}`}
                            >
                              {b.plan_label} <ChevronDown className="h-3 w-3" />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent>
                            <DropdownMenuItem onClick={() => changePlan(b.id, "free")} data-testid={`plan-free-${b.id}`}>
                              Free (50 customers)
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => changePlan(b.id, "basic")} data-testid={`plan-basic-${b.id}`}>
                              Basic (200 customers)
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => changePlan(b.id, "pro")} data-testid={`plan-pro-${b.id}`}>
                              Pro (Unlimited)
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                      <td className="px-5 py-3">
                        <div className="text-xs text-slate-700 tabular-nums">
                          {b.customer_count}{b.plan === "pro" ? "" : ` / ${b.customer_limit}`}
                        </div>
                        {b.plan !== "pro" && (
                          <div className="mt-1 h-1.5 bg-slate-100 rounded-full w-28 overflow-hidden">
                            <div
                              className={`h-full ${usagePct >= 90 ? "bg-rose-500" : usagePct >= 70 ? "bg-amber-500" : "bg-emerald-500"}`}
                              style={{ width: `${usagePct}%` }}
                            />
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-3 font-semibold tabular-nums text-slate-900">
                        {inr(b.total_revenue)}
                      </td>
                      <td className="px-5 py-3">
                        {b.active ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700">
                            <span className="h-1.5 w-1.5 rounded-full bg-rose-500" /> Suspended
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => toggleActive(b.id, !b.active)}
                            data-testid={`toggle-active-${b.id}`}
                          >
                            {b.active ? "Suspend" : "Activate"}
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button size="sm" variant="outline" className="text-rose-600 border-rose-200 hover:bg-rose-50" data-testid={`delete-biz-${b.id}`}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle className="flex items-center gap-2 text-rose-700">
                                  <AlertTriangle className="h-5 w-5" /> Delete {b.name}?
                                </AlertDialogTitle>
                                <AlertDialogDescription>
                                  This will permanently delete the business, all its customers, orders, payments, and the owner login. This action cannot be undone.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  className="bg-rose-600 hover:bg-rose-700"
                                  onClick={() => remove(b.id)}
                                  data-testid={`confirm-delete-${b.id}`}
                                >
                                  Yes, delete
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
