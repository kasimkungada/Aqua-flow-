import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Droplet, ArrowUpRight, Users, Truck, ClipboardList, Wallet,
  AlertTriangle, Package, IndianRupee, Sparkles, MessageSquare, BellRing, FileText,
} from "lucide-react";
import { api, inr } from "../lib/api";
import StatusBadge from "../components/StatusBadge";
import { Card } from "../components/ui/card";
import { Button } from "../components/ui/button";

function StatCard({ icon: Icon, label, hindi, value, accent, testId }) {
  return (
    <Card
      data-testid={testId}
      className="p-5 bg-white border-slate-200 rounded-xl shadow-sm hover:shadow-md transition-shadow"
    >
      <div className="flex items-start justify-between">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {label}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">{hindi}</div>
        </div>
        <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${accent}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
      <div className="mt-4 text-3xl font-heading font-bold text-slate-900 tabular-nums">
        {value}
      </div>
    </Card>
  );
}

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [banners, setBanners] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get("/dashboard/stats"),
      api.get("/whatsapp/banners"),
    ])
      .then(([s, b]) => { setStats(s.data); setBanners(b.data); })
      .finally(() => setLoading(false));
  }, []);

  if (loading || !stats) {
    return (
      <div className="py-20 text-center text-slate-500" data-testid="dashboard-loading">
        Loading dashboard…
      </div>
    );
  }

  const maxTrend = Math.max(1, ...stats.trend.map((t) => t.delivered));

  return (
    <div className="space-y-8" data-testid="dashboard-page">
      {/* Auto-WhatsApp banners */}
      {banners && <AutoWhatsAppBanners banners={banners} />}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-700 bg-sky-50 border border-sky-100 rounded-full px-2.5 py-1">
            <Sparkles className="h-3.5 w-3.5" /> Live overview
          </div>
          <h1 className="mt-3 text-3xl sm:text-4xl font-heading font-bold text-slate-900 tracking-tight">
            Dashboard <span className="text-slate-400 font-normal">(डैशबोर्ड)</span>
          </h1>
          <p className="text-slate-600 mt-1">
            Aaj ka business snapshot — your orders, customers & khata in one view.
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/orders">
            <Button variant="outline" data-testid="view-orders-cta">
              View Orders <ArrowUpRight className="h-4 w-4 ml-1" />
            </Button>
          </Link>
          <Link to="/customers">
            <Button className="bg-sky-600 hover:bg-sky-700" data-testid="add-customer-cta">
              + New Customer
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={ClipboardList}
          label="Total Orders"
          hindi="कुल ऑर्डर"
          value={stats.total_orders}
          accent="bg-sky-50 text-sky-700"
          testId="stat-total-orders"
        />
        <StatCard
          icon={Users}
          label="Active Customers"
          hindi="सक्रिय ग्राहक"
          value={stats.active_customers}
          accent="bg-indigo-50 text-indigo-700"
          testId="stat-active-customers"
        />
        <StatCard
          icon={Truck}
          label="Pending Deliveries"
          hindi="बाकी डिलीवरी"
          value={stats.pending_deliveries}
          accent="bg-amber-50 text-amber-700"
          testId="stat-pending-deliveries"
        />
        <StatCard
          icon={IndianRupee}
          label="Monthly Revenue"
          hindi="इस महीने की आमदनी"
          value={inr(stats.monthly_revenue)}
          accent="bg-emerald-50 text-emerald-700"
          testId="stat-monthly-revenue"
        />
      </div>

      {/* Secondary row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2 p-5 bg-white border-slate-200 rounded-xl shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Deliveries — last 7 days
              </div>
              <div className="text-[11px] text-slate-400">पिछले 7 दिन की डिलीवरी</div>
            </div>
            <div className="text-sm text-slate-500">
              {stats.status_counts.delivered} delivered total
            </div>
          </div>
          <div className="grid grid-cols-7 gap-2 items-end h-40" data-testid="delivery-trend-chart">
            {stats.trend.map((t) => {
              const h = Math.max(8, Math.round((t.delivered / maxTrend) * 140));
              return (
                <div key={t.date} className="flex flex-col items-center gap-1">
                  <div
                    className="w-full rounded-md bg-gradient-to-t from-sky-600 to-sky-400 transition-all"
                    style={{ height: `${h}px` }}
                    title={`${t.delivered} delivered`}
                  />
                  <div className="text-[10px] text-slate-500">{t.date.slice(5)}</div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="p-5 bg-white border-slate-200 rounded-xl shadow-sm space-y-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Khata Summary (खाता)
            </div>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-slate-600">Outstanding Dues</div>
              <div className="text-xs text-slate-400">बकाया राशि</div>
            </div>
            <div className="text-2xl font-heading font-bold text-rose-600 tabular-nums" data-testid="outstanding-dues">
              {inr(stats.outstanding_dues)}
            </div>
          </div>
          <div className="h-px bg-slate-100" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-slate-700">
              <Package className="h-4 w-4 text-slate-500" />
              <div>
                <div className="text-sm">Full Jars</div>
                <div className="text-xs text-slate-400">भरे जार</div>
              </div>
            </div>
            <div className="text-lg font-semibold tabular-nums" data-testid="dashboard-full-jars">{stats.full_jars}</div>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-slate-700">
              <Droplet className="h-4 w-4 text-slate-500" />
              <div>
                <div className="text-sm">Empty Jars</div>
                <div className="text-xs text-slate-400">खाली जार</div>
              </div>
            </div>
            <div className="text-lg font-semibold tabular-nums">{stats.empty_jars}</div>
          </div>
          {stats.low_stock && (
            <div
              className="flex items-start gap-2 text-sm bg-amber-50 border border-amber-200 text-amber-800 rounded-lg px-3 py-2"
              data-testid="low-stock-alert"
            >
              <AlertTriangle className="h-4 w-4 mt-0.5" />
              <div>
                <div className="font-semibold">Low stock alert</div>
                <div className="text-xs">Refill full jars soon — कम स्टॉक।</div>
              </div>
            </div>
          )}
          <Link to="/inventory">
            <Button variant="outline" className="w-full" data-testid="manage-inventory-cta">
              <Wallet className="h-4 w-4 mr-2" /> Manage Inventory
            </Button>
          </Link>
        </Card>
      </div>

      {/* Area-wise pending */}
      <Card className="bg-white border-slate-200 rounded-xl shadow-sm overflow-hidden" data-testid="area-pending-card">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div>
            <div className="font-heading font-semibold text-slate-900">Pending by Area</div>
            <div className="text-xs text-slate-500">इलाका-वार बाकी डिलीवरी</div>
          </div>
          <Link to="/deliveries" className="text-sm text-sky-700 hover:underline" data-testid="goto-deliveries">
            Plan route →
          </Link>
        </div>
        {stats.area_pending && stats.area_pending.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 p-5">
            {stats.area_pending.map((a) => (
              <div key={a.area}
                className="flex items-center justify-between px-4 py-3 rounded-lg border border-slate-200 bg-slate-50/60 hover:bg-sky-50/60 hover:border-sky-200 transition-colors"
                data-testid={`area-pending-${a.area}`}>
                <div className="flex items-center gap-2 min-w-0">
                  <div className="h-8 w-8 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
                    <Truck className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-medium text-slate-900 truncate">{a.area}</div>
                    {a.staff_name ? (
                      <div className="text-[11px] text-slate-500 truncate">Staff: {a.staff_name}</div>
                    ) : a.area !== "Unassigned" ? (
                      <div className="text-[11px] text-amber-700 truncate">No staff assigned</div>
                    ) : null}
                  </div>
                </div>
                <span className="text-sm font-semibold text-sky-700 shrink-0 ml-2">{a.count} pending</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="px-5 py-8 text-center text-slate-500 text-sm">
            No pending deliveries.
          </div>
        )}
      </Card>

      {/* Recent orders */}
      <Card className="bg-white border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div>
            <div className="font-heading font-semibold text-slate-900">Recent Orders</div>
            <div className="text-xs text-slate-500">हाल ही के ऑर्डर</div>
          </div>
          <Link to="/orders" className="text-sm text-sky-700 hover:underline" data-testid="see-all-orders">
            See all →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm" data-testid="recent-orders-table">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="text-left px-5 py-3 font-semibold">Customer</th>
                <th className="text-left px-5 py-3 font-semibold">Jars</th>
                <th className="text-left px-5 py-3 font-semibold">Amount</th>
                <th className="text-left px-5 py-3 font-semibold">Status</th>
                <th className="text-left px-5 py-3 font-semibold">Delivery Boy</th>
              </tr>
            </thead>
            <tbody>
              {stats.recent_orders.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-slate-500">
                    No orders yet.
                  </td>
                </tr>
              )}
              {stats.recent_orders.map((o) => (
                <tr key={o.id} className="border-t border-slate-100 hover:bg-slate-50/50">
                  <td className="px-5 py-3">
                    <div className="font-medium text-slate-900">{o.customer_name}</div>
                    <div className="text-xs text-slate-500">{o.customer_phone}</div>
                  </td>
                  <td className="px-5 py-3 tabular-nums">{o.jar_quantity}</td>
                  <td className="px-5 py-3 tabular-nums font-medium">{inr(o.total_amount)}</td>
                  <td className="px-5 py-3"><StatusBadge status={o.status} /></td>
                  <td className="px-5 py-3 text-slate-700">{o.delivery_boy_name || <span className="text-slate-400">—</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}


function AutoWhatsAppBanners({ banners }) {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth() + 1;
  const dateIso = now.toISOString().slice(0, 10);

  const showMonthEnd = banners.day_of_month <= 5 && banners.customers_total > 0;
  const showWeekly = banners.weekday === "Sunday" && banners.customers_with_due > 0;
  const showDelivery = banners.delivered_today > 0;

  const banners_list = [];
  if (showMonthEnd) {
    banners_list.push({
      key: "bills",
      tone: "sky",
      icon: FileText,
      title: `${banners.customers_total} customers ko bill bhejna hai`,
      sub: "Month-start: open monthly bills queue & send via WhatsApp.",
      cta: "Send All Bills",
      to: `/bulk-whatsapp?mode=bills&year=${year}&month=${month}`,
      testId: "banner-bills",
    });
  }
  if (showWeekly) {
    banners_list.push({
      key: "reminders",
      tone: "amber",
      icon: BellRing,
      title: `${banners.customers_with_due} customers ko reminder bhejna hai`,
      sub: "Sunday reminder list — open the queue and send all reminders.",
      cta: "Send All Reminders",
      to: "/bulk-whatsapp?mode=reminders",
      testId: "banner-reminders",
    });
  }
  if (showDelivery) {
    banners_list.push({
      key: "deliveries",
      tone: "emerald",
      icon: MessageSquare,
      title: `Aaj ${banners.delivered_today} deliveries complete hui`,
      sub: "Confirmation bhejna hai? Tap to send WhatsApp confirms.",
      cta: "Send Confirmations",
      to: `/bulk-whatsapp?mode=delivery-confirms&date=${dateIso}`,
      testId: "banner-confirms",
    });
  }
  if (banners_list.length === 0) return null;

  const tones = {
    sky: "bg-sky-50 border-sky-200 text-sky-900",
    amber: "bg-amber-50 border-amber-200 text-amber-900",
    emerald: "bg-emerald-50 border-emerald-200 text-emerald-900",
  };
  const btnTones = {
    sky: "bg-sky-600 hover:bg-sky-700",
    amber: "bg-amber-500 hover:bg-amber-600",
    emerald: "bg-emerald-600 hover:bg-emerald-700",
  };

  return (
    <div className="space-y-3" data-testid="dashboard-banners">
      {banners_list.map((b) => (
        <div key={b.key}
          className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border px-4 py-3 ${tones[b.tone]}`}
          data-testid={b.testId}>
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-xl bg-white/60 flex items-center justify-center">
              <b.icon className="h-5 w-5" />
            </div>
            <div>
              <div className="font-heading font-semibold">{b.title}</div>
              <div className="text-xs opacity-80">{b.sub}</div>
            </div>
          </div>
          <Link to={b.to}>
            <Button className={`${btnTones[b.tone]} text-white`}>
              {b.cta} <ArrowUpRight className="h-4 w-4 ml-1" />
            </Button>
          </Link>
        </div>
      ))}
    </div>
  );
}
