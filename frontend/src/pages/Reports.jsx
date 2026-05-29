import { useEffect, useState } from "react";
import {
  BarChart3, Calendar, CalendarDays, CalendarRange, Download,
  TrendingUp, Truck, IndianRupee, Users, Package, Award, Droplets,
  FileSpreadsheet, FileDown,
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, LineChart, Line,
} from "recharts";
import { api, inr, API } from "../lib/api";
import { Card } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../components/ui/tabs";
import { toast } from "sonner";

function Metric({ icon: Icon, label, hindi, value, accent, testId }) {
  return (
    <Card className="p-5 bg-white border-slate-200 rounded-xl shadow-sm" data-testid={testId}>
      <div className="flex items-start justify-between">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</div>
          <div className="text-[11px] text-slate-400 mt-0.5">{hindi}</div>
        </div>
        <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${accent}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
      <div className="mt-4 text-3xl font-heading font-bold text-slate-900 tabular-nums">{value}</div>
    </Card>
  );
}

function SectionTitle({ en, hi }) {
  return (
    <div className="mb-3">
      <div className="font-heading font-semibold text-slate-900">{en}</div>
      <div className="text-xs text-slate-500">{hi}</div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="py-8 text-center text-slate-500 text-sm">No data yet.</div>
  );
}

export default function Reports() {
  const [tab, setTab] = useState("daily");
  const [daily, setDaily] = useState(null);
  const [weekly, setWeekly] = useState(null);
  const [monthly, setMonthly] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const [d, w, m] = await Promise.all([
          api.get("/reports/daily"),
          api.get("/reports/weekly"),
          api.get("/reports/monthly"),
        ]);
        setDaily(d.data); setWeekly(w.data); setMonthly(m.data);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const exportPDF = () => window.print();

  const downloadFile = async (path, filename) => {
    try {
      const token = localStorage.getItem("aquaflow_token");
      const res = await fetch(`${API}${path}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error(await res.text());
      const blob = await res.blob();
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(link.href);
    } catch (e) {
      toast.error("Download failed");
    }
  };

  const downloadExcel = () => {
    if (!monthly) return;
    const now = new Date();
    const y = now.getUTCFullYear();
    const m = now.getUTCMonth() + 1;
    downloadFile(`/reports/export/excel?year=${y}&month=${m}`, `aquaflow_${y}_${String(m).padStart(2, "0")}.xlsx`);
  };

  if (loading || !daily) {
    return <div className="py-20 text-center text-slate-500" data-testid="reports-loading">Loading reports…</div>;
  }

  return (
    <div className="space-y-6" data-testid="reports-page">
      <style>{`
        @media print {
          aside, [data-testid='open-sidebar-button'], [role='dialog'],
          [data-testid='reports-tabs'], [data-testid='download-pdf-button'] { display: none !important; }
          main { padding: 0 !important; }
          .App, body { background: white !important; }
        }
      `}</style>

      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-700 bg-sky-50 border border-sky-100 rounded-full px-2.5 py-1">
            <BarChart3 className="h-3.5 w-3.5" /> Reports
          </div>
          <h1 className="mt-3 text-3xl sm:text-4xl font-heading font-bold text-slate-900 tracking-tight">
            Reports <span className="text-slate-400 font-normal">(रिपोर्ट)</span>
          </h1>
          <p className="text-slate-600 mt-1">
            Daily, weekly & monthly performance at a glance.
          </p>
        </div>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="bg-white border border-slate-200" data-testid="reports-tabs">
          <TabsTrigger value="daily" data-testid="tab-daily" className="gap-2">
            <Calendar className="h-4 w-4" /> Daily <span className="text-slate-400 text-[11px]">(आज)</span>
          </TabsTrigger>
          <TabsTrigger value="weekly" data-testid="tab-weekly" className="gap-2">
            <CalendarRange className="h-4 w-4" /> Weekly <span className="text-slate-400 text-[11px]">(साप्ताहिक)</span>
          </TabsTrigger>
          <TabsTrigger value="monthly" data-testid="tab-monthly" className="gap-2">
            <CalendarDays className="h-4 w-4" /> Monthly <span className="text-slate-400 text-[11px]">(मासिक)</span>
          </TabsTrigger>
        </TabsList>

        {/* ---------------- DAILY ---------------- */}
        <TabsContent value="daily" className="space-y-6 mt-6" data-testid="daily-report">
          <div className="text-sm text-slate-500">Report for <span className="font-medium text-slate-700">{daily.date}</span></div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Metric icon={Truck} label="Deliveries Today" hindi="आज की डिलीवरी"
              value={daily.delivered_today} accent="bg-emerald-50 text-emerald-700"
              testId="daily-deliveries" />
            <Metric icon={IndianRupee} label="Revenue Collected" hindi="आज की वसूली"
              value={inr(daily.revenue_today)} accent="bg-sky-50 text-sky-700"
              testId="daily-revenue" />
            <Metric icon={Package} label="Pending Deliveries" hindi="बाकी डिलीवरी"
              value={daily.pending_today} accent="bg-amber-50 text-amber-700"
              testId="daily-pending" />
            <Metric icon={Droplets} label="Jars Delivered / Returned" hindi="जार भेजे / वापस"
              value={`${daily.jars_delivered} / ${daily.jars_returned}`}
              accent="bg-indigo-50 text-indigo-700"
              testId="daily-jars" />
          </div>

          <Card className="bg-white border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100">
              <SectionTitle en="Delivery Staff Performance Today" hi="आज का डिलीवरी प्रदर्शन" />
            </div>
            {daily.staff_performance.length === 0 ? <EmptyState /> : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm" data-testid="daily-staff-table">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="text-left px-5 py-3 font-semibold">Staff</th>
                      <th className="text-left px-5 py-3 font-semibold">Deliveries</th>
                      <th className="text-left px-5 py-3 font-semibold">Jars</th>
                      <th className="text-right px-5 py-3 font-semibold">Revenue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {daily.staff_performance.map((s) => (
                      <tr key={s.id || "na"} className="border-t border-slate-100">
                        <td className="px-5 py-3 font-medium">{s.name}</td>
                        <td className="px-5 py-3 tabular-nums">{s.deliveries}</td>
                        <td className="px-5 py-3 tabular-nums">{s.jars}</td>
                        <td className="px-5 py-3 text-right font-semibold text-emerald-700 tabular-nums">{inr(s.revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </TabsContent>

        {/* ---------------- WEEKLY ---------------- */}
        <TabsContent value="weekly" className="space-y-6 mt-6" data-testid="weekly-report">
          <div className="text-sm text-slate-500">
            {weekly.range_start} → {weekly.range_end}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Metric icon={Truck} label="Total Orders" hindi="कुल ऑर्डर"
              value={weekly.total_orders} accent="bg-sky-50 text-sky-700"
              testId="weekly-orders" />
            <Metric icon={IndianRupee} label="Week Revenue" hindi="हफ्ते की आमदनी"
              value={inr(weekly.week_revenue)} accent="bg-emerald-50 text-emerald-700"
              testId="weekly-revenue" />
            <Metric icon={TrendingUp} label="Delivery Success %" hindi="डिलीवरी सफलता"
              value={`${weekly.success_rate}%`} accent="bg-indigo-50 text-indigo-700"
              testId="weekly-success" />
            <Metric icon={Package} label="Outstanding Dues" hindi="बकाया"
              value={inr(weekly.outstanding_dues)} accent="bg-rose-50 text-rose-700"
              testId="weekly-outstanding" />
          </div>

          <Card className="p-5 bg-white border-slate-200 rounded-xl">
            <SectionTitle en="Day-wise Revenue" hi="रोज़ाना की आमदनी" />
            <div className="h-64" data-testid="weekly-chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weekly.chart} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#64748b" }} />
                  <YAxis tick={{ fontSize: 11, fill: "#64748b" }} />
                  <Tooltip formatter={(v) => inr(v)} />
                  <Bar dataKey="revenue" fill="#0284c7" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="bg-white border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100">
              <SectionTitle en="Top 5 Customers this week" hi="हफ्ते के शीर्ष ग्राहक" />
            </div>
            {weekly.top_customers.length === 0 ? <EmptyState /> : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm" data-testid="weekly-top-customers">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="text-left px-5 py-3 font-semibold">Customer</th>
                      <th className="text-left px-5 py-3 font-semibold">Orders</th>
                      <th className="text-left px-5 py-3 font-semibold">Jars</th>
                      <th className="text-right px-5 py-3 font-semibold">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {weekly.top_customers.map((c, idx) => (
                      <tr key={c.id} className="border-t border-slate-100">
                        <td className="px-5 py-3 font-medium">
                          <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-sky-100 text-sky-700 text-xs font-bold mr-2">
                            {idx + 1}
                          </span>
                          {c.name}
                        </td>
                        <td className="px-5 py-3 tabular-nums">{c.orders}</td>
                        <td className="px-5 py-3 tabular-nums">{c.jars}</td>
                        <td className="px-5 py-3 text-right font-semibold tabular-nums">{inr(c.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </TabsContent>

        {/* ---------------- MONTHLY ---------------- */}
        <TabsContent value="monthly" className="space-y-6 mt-6" data-testid="monthly-report">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="text-sm text-slate-500">
              Month: <span className="font-medium text-slate-700">{monthly.month_label}</span>
            </div>
          <div className="flex gap-2 flex-wrap">
            <Button onClick={downloadExcel} variant="outline"
              data-testid="download-excel-button">
              <FileSpreadsheet className="h-4 w-4 mr-1" /> Excel
            </Button>
            <Button onClick={exportPDF} className="bg-slate-900 hover:bg-slate-800 text-white"
              data-testid="download-pdf-button">
              <Download className="h-4 w-4 mr-1" /> Download PDF
            </Button>
          </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Metric icon={IndianRupee} label="Month Revenue" hindi="महीने की आमदनी"
              value={inr(monthly.month_revenue)} accent="bg-emerald-50 text-emerald-700"
              testId="monthly-revenue" />
            <Metric icon={Droplets} label="Jars Delivered" hindi="कुल जार"
              value={monthly.jars_delivered} accent="bg-sky-50 text-sky-700"
              testId="monthly-jars" />
            <Metric icon={Users} label="New Customers" hindi="नए ग्राहक"
              value={monthly.new_customers} accent="bg-indigo-50 text-indigo-700"
              testId="monthly-new-customers" />
            <Metric icon={Truck} label="Total Orders" hindi="कुल ऑर्डर"
              value={monthly.total_orders} accent="bg-amber-50 text-amber-700"
              testId="monthly-orders" />
          </div>

          <Card className="p-5 bg-white border-slate-200 rounded-xl">
            <SectionTitle en="Revenue — last 6 months" hi="पिछले 6 महीने की आमदनी" />
            <div className="h-72" data-testid="monthly-chart">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthly.chart} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#64748b" }} />
                  <YAxis tick={{ fontSize: 11, fill: "#64748b" }} />
                  <Tooltip formatter={(v) => inr(v)} />
                  <Line type="monotone" dataKey="revenue" stroke="#0284c7" strokeWidth={3}
                    dot={{ fill: "#0284c7", r: 4 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="bg-white border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
              <Award className="h-4 w-4 text-amber-500" />
              <div>
                <div className="font-heading font-semibold text-slate-900">Best Performing Staff</div>
                <div className="text-xs text-slate-500">सर्वश्रेष्ठ डिलीवरी वाले</div>
              </div>
            </div>
            {monthly.best_staff.length === 0 ? <EmptyState /> : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm" data-testid="monthly-best-staff">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="text-left px-5 py-3 font-semibold">Rank</th>
                      <th className="text-left px-5 py-3 font-semibold">Staff</th>
                      <th className="text-left px-5 py-3 font-semibold">Deliveries</th>
                      <th className="text-left px-5 py-3 font-semibold">Jars</th>
                      <th className="text-right px-5 py-3 font-semibold">Revenue Generated</th>
                    </tr>
                  </thead>
                  <tbody>
                    {monthly.best_staff.map((s, idx) => (
                      <tr key={s.id || idx} className="border-t border-slate-100">
                        <td className="px-5 py-3">
                          <span className={`inline-flex items-center justify-center h-7 w-7 rounded-full text-xs font-bold ${
                            idx === 0 ? "bg-amber-100 text-amber-700" :
                            idx === 1 ? "bg-slate-200 text-slate-700" :
                            idx === 2 ? "bg-orange-100 text-orange-700" :
                            "bg-slate-100 text-slate-600"
                          }`}>
                            {idx + 1}
                          </span>
                        </td>
                        <td className="px-5 py-3 font-medium">{s.name}</td>
                        <td className="px-5 py-3 tabular-nums">{s.deliveries}</td>
                        <td className="px-5 py-3 tabular-nums">{s.jars}</td>
                        <td className="px-5 py-3 text-right font-semibold text-emerald-700 tabular-nums">{inr(s.revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
