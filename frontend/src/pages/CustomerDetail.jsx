import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft, Phone, MapPin, Calendar, Download, Share2, Save, BookOpen,
  History, IndianRupee, Droplets, CreditCard, CheckCircle2, FileDown,
} from "lucide-react";
import { api, inr, formatApiError, API } from "../lib/api";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Card } from "../components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../components/ui/tabs";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "../components/ui/select";
import StatusBadge from "../components/StatusBadge";
import { useBusiness } from "../context/BusinessContext";
import { billMessage, openWhatsApp } from "../lib/whatsapp";
import { toast } from "sonner";

const MONTHS = [
  { v: 1, en: "January", hi: "जनवरी", gu: "જાન્યુઆરી" },
  { v: 2, en: "February", hi: "फ़रवरी", gu: "ફેબ્રુઆરી" },
  { v: 3, en: "March", hi: "मार्च", gu: "માર્ચ" },
  { v: 4, en: "April", hi: "अप्रैल", gu: "એપ્રિલ" },
  { v: 5, en: "May", hi: "मई", gu: "મે" },
  { v: 6, en: "June", hi: "जून", gu: "જૂન" },
  { v: 7, en: "July", hi: "जुलाई", gu: "જુલાઈ" },
  { v: 8, en: "August", hi: "अगस्त", gu: "ઓગસ્ટ" },
  { v: 9, en: "September", hi: "सितंबर", gu: "સપ્ટેમ્બર" },
  { v: 10, en: "October", hi: "अक्टूबर", gu: "ઓક્ટોબર" },
  { v: 11, en: "November", hi: "नवंबर", gu: "નવેમ્બર" },
  { v: 12, en: "December", hi: "दिसंबर", gu: "ડિસેમ્બર" },
];

function L({ en, hi, gu }) {
  return (
    <span>
      {en} <span className="text-slate-400">/ {hi} / {gu}</span>
    </span>
  );
}

function buildWhatsAppText(c, data, monthLabel, businessName) {
  const msg = billMessage({
    businessName,
    customerName: c.name,
    monthLabel,
    totalJars: data.total_jars_delivered,
    monthAmount: data.month_amount,
    prevDue: data.previous_due,
    grandTotal: data.grand_total_due,
  });
  return msg;
}

function KhataTab({ customer }) {
  const { business } = useBusiness();
  const businessName = business?.business_name || "AquaFlow";
  const today = new Date();
  const [year, setYear] = useState(today.getUTCFullYear());
  const [month, setMonth] = useState(today.getUTCMonth() + 1);
  const [data, setData] = useState(null);
  const [editing, setEditing] = useState({}); // day -> {jars_delivered, jars_returned, notes}
  const [savingDay, setSavingDay] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/customers/${customer.id}/khata`, {
        params: { year, month },
      });
      setData(data);
      setEditing({});
    } catch (e) {
      toast.error(formatApiError(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [year, month, customer.id]);

  const monthLabel = useMemo(() => {
    const m = MONTHS.find((x) => x.v === month);
    return m ? `${m.en} ${year}` : `${month}/${year}`;
  }, [month, year]);

  const setDayField = (day, field, value) => {
    setEditing((prev) => {
      const base = prev[day] || data.entries.find((e) => e.day === day) || {};
      return {
        ...prev,
        [day]: {
          jars_delivered: base.jars_delivered ?? 0,
          jars_returned: base.jars_returned ?? 0,
          notes: base.notes ?? "",
          [field]: value,
        },
      };
    });
  };

  const saveDay = async (day) => {
    const draft = editing[day];
    if (!draft) return;
    setSavingDay(day);
    try {
      await api.put(`/customers/${customer.id}/khata`, {
        year, month, day,
        jars_delivered: Number(draft.jars_delivered) || 0,
        jars_returned: Number(draft.jars_returned) || 0,
        notes: draft.notes || "",
      });
      toast.success(`Day ${day} saved`);
      await load();
    } catch (e) {
      toast.error(formatApiError(e));
    } finally {
      setSavingDay(null);
    }
  };

  const downloadPDF = () => window.print();

  const downloadServerPDF = async () => {
    try {
      const token = localStorage.getItem("aquaflow_token");
      const url = `${API}/reports/export/pdf?year=${year}&month=${month}&customer_id=${customer.id}`;
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error(await res.text());
      const blob = await res.blob();
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `${customer.name.replace(/\s+/g, "_")}_${year}_${String(month).padStart(2, "0")}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(link.href);
    } catch (e) {
      toast.error("PDF download failed");
    }
  };

  const payNowUPI = () => {
    const upi = business?.upi_id;
    if (!upi) {
      toast.error("UPI ID not set. Add it in Business Settings.");
      return;
    }
    if (!data || data.grand_total_due <= 0) {
      toast.info("No outstanding amount to pay.");
      return;
    }
    const params = new URLSearchParams({
      pa: upi,
      pn: businessName,
      am: data.grand_total_due.toFixed(2),
      cu: "INR",
      tn: `${businessName} - ${monthLabel}`,
    });
    window.location.href = `upi://pay?${params.toString()}`;
  };

  const markPaid = async () => {
    if (!data || data.grand_total_due <= 0) {
      toast.info("Nothing to record — total is zero.");
      return;
    }
    if (!window.confirm(`Record full payment of ${inr(data.grand_total_due)} from ${customer.name}?`)) return;
    try {
      await api.post("/payments", {
        customer_id: customer.id,
        amount: data.grand_total_due,
        mode: "online",
        note: `UPI payment for ${monthLabel}`,
      });
      toast.success("Payment recorded");
      await load();
    } catch (e) {
      toast.error(formatApiError(e));
    }
  };

  const waShare = () => {
    if (!data) return;
    const text = buildWhatsAppText(customer, data, monthLabel, businessName);
    if (!openWhatsApp(customer.phone, text)) toast.error("Phone number missing");
  };

  if (loading || !data) {
    return <div className="py-20 text-center text-slate-500" data-testid="khata-loading">Loading khata…</div>;
  }

  const yearOptions = [];
  for (let y = today.getUTCFullYear(); y >= today.getUTCFullYear() - 4; y--) yearOptions.push(y);

  return (
    <div className="space-y-5" data-testid="khata-tab">
      <style>{`
        @media print {
          aside, [data-testid='open-sidebar-button'], .no-print { display: none !important; }
          main { padding: 0 !important; }
          .App, body { background: white !important; }
          .print-area { box-shadow: none !important; border: 1px solid #cbd5e1; }
          .print-only { display: block !important; }
        }
        .print-only { display: none; }
      `}</style>

      {/* Controls (no print) */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-2">
          <Select value={String(month)} onValueChange={(v) => setMonth(Number(v))}>
            <SelectTrigger className="w-[200px]" data-testid="khata-month-select">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MONTHS.map((m) => (
                <SelectItem key={m.v} value={String(m.v)}>{m.en} / {m.hi} / {m.gu}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={String(year)} onValueChange={(v) => setYear(Number(v))}>
            <SelectTrigger className="w-[110px]" data-testid="khata-year-select">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {yearOptions.map((y) => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" onClick={downloadPDF} data-testid="khata-pdf-button">
            <Download className="h-4 w-4 mr-1" /> Print
          </Button>
          <Button variant="outline" onClick={downloadServerPDF} data-testid="khata-server-pdf-button">
            <FileDown className="h-4 w-4 mr-1" /> PDF Bill
          </Button>
          <Button onClick={payNowUPI}
            disabled={!business?.upi_id || !data || data.grand_total_due <= 0}
            className="bg-indigo-600 hover:bg-indigo-700 text-white"
            data-testid="khata-pay-now-button">
            <CreditCard className="h-4 w-4 mr-1" /> Pay Now (UPI)
          </Button>
          <Button onClick={markPaid}
            disabled={!data || data.grand_total_due <= 0}
            className="bg-amber-500 hover:bg-amber-600 text-white"
            data-testid="khata-mark-paid-button">
            <CheckCircle2 className="h-4 w-4 mr-1" /> Mark as Paid
          </Button>
          <Button onClick={waShare} className="bg-emerald-600 hover:bg-emerald-700 text-white"
            data-testid="khata-whatsapp-button">
            <Share2 className="h-4 w-4 mr-1" /> WhatsApp
          </Button>
        </div>
      </div>

      {/* Printable area */}
      <Card className="print-area p-0 bg-white border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-200 flex items-start justify-between flex-wrap gap-3">
          <div className="flex items-start gap-3">
            {business?.logo_data_url && (
              <img src={business.logo_data_url} alt="logo" className="h-12 w-12 rounded-lg object-cover border border-slate-200" />
            )}
            <div>
              <div className="font-heading text-2xl font-bold text-slate-900">{businessName} Khata</div>
              <div className="text-xs text-slate-500">
                बही खाता / બહીખાતું — {monthLabel}
              </div>
            </div>
          </div>
          <div className="text-right text-sm">
            <div className="font-semibold text-slate-900">{customer.name}</div>
            <div className="text-slate-600">{customer.phone}</div>
            <div className="text-slate-500 max-w-[260px]">{customer.address}</div>
            <div className="text-slate-500 mt-1">Rate: {inr(data.price_per_jar)} / jar</div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm" data-testid="khata-table">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="text-left px-4 py-3 font-semibold w-16">Date<br/><span className="text-[10px] text-slate-400 font-normal">तारीख / તારીખ</span></th>
                <th className="text-left px-4 py-3 font-semibold">Jars Delivered<br/><span className="text-[10px] text-slate-400 font-normal">भेजे / મોકલ્યા</span></th>
                <th className="text-left px-4 py-3 font-semibold">Jars Returned<br/><span className="text-[10px] text-slate-400 font-normal">वापस / પાછા</span></th>
                <th className="text-left px-4 py-3 font-semibold">Balance Jars<br/><span className="text-[10px] text-slate-400 font-normal">बैलेंस / બેલેન્સ</span></th>
                <th className="text-left px-4 py-3 font-semibold">Notes<br/><span className="text-[10px] text-slate-400 font-normal">टिप्पणी / નોંધ</span></th>
                <th className="px-3 py-3 w-20 no-print"></th>
              </tr>
            </thead>
            <tbody>
              {data.entries.map((e) => {
                const draft = editing[e.day];
                const jd = draft?.jars_delivered ?? e.jars_delivered;
                const jr = draft?.jars_returned ?? e.jars_returned;
                const nt = draft?.notes ?? e.notes;
                const dirty = !!draft;
                return (
                  <tr key={e.day} className="border-t border-slate-100 even:bg-slate-50/40">
                    <td className="px-4 py-2 font-medium tabular-nums">
                      {String(e.day).padStart(2, "0")}
                    </td>
                    <td className="px-4 py-2">
                      <Input type="number" min="0" value={jd}
                        onChange={(ev) => setDayField(e.day, "jars_delivered", ev.target.value)}
                        className="h-9 w-20"
                        data-testid={`khata-jd-${e.day}`} />
                    </td>
                    <td className="px-4 py-2">
                      <Input type="number" min="0" value={jr}
                        onChange={(ev) => setDayField(e.day, "jars_returned", ev.target.value)}
                        className="h-9 w-20"
                        data-testid={`khata-jr-${e.day}`} />
                    </td>
                    <td className="px-4 py-2 tabular-nums font-medium">{e.balance_jars}</td>
                    <td className="px-4 py-2">
                      <Input value={nt}
                        onChange={(ev) => setDayField(e.day, "notes", ev.target.value)}
                        placeholder="—"
                        className="h-9"
                        data-testid={`khata-notes-${e.day}`} />
                    </td>
                    <td className="px-3 py-2 no-print">
                      {dirty && (
                        <Button size="sm" onClick={() => saveDay(e.day)}
                          disabled={savingDay === e.day}
                          className="bg-sky-600 hover:bg-sky-700 h-8"
                          data-testid={`khata-save-${e.day}`}>
                          <Save className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Summary footer */}
        <div className="bg-slate-50 border-t-2 border-slate-200 px-6 py-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
          data-testid="khata-summary">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Jars Delivered</div>
            <div className="text-[11px] text-slate-400">कुल बोतल / કુલ બોટલ</div>
            <div className="mt-2 text-2xl font-heading font-bold text-slate-900 tabular-nums"
              data-testid="khata-total-jars">{data.total_jars_delivered}</div>
            <div className="text-xs text-slate-500 mt-1">Returned: {data.total_jars_returned}</div>
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">Month Amount</div>
            <div className="text-[11px] text-slate-400">कुल रू. / કુલ રૂ.</div>
            <div className="mt-2 text-2xl font-heading font-bold text-slate-900 tabular-nums"
              data-testid="khata-month-amount">{inr(data.month_amount)}</div>
            <div className="text-xs text-slate-500 mt-1">
              {data.total_jars_delivered} × {inr(data.price_per_jar)}
            </div>
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">Previous Due</div>
            <div className="text-[11px] text-slate-400">पिछला बाकी / આગળા બાકી</div>
            <div className="mt-2 text-2xl font-heading font-bold text-slate-900 tabular-nums"
              data-testid="khata-previous-due">{inr(data.previous_due)}</div>
            <div className="text-xs text-slate-500 mt-1">Paid this month: {inr(data.month_payments)}</div>
          </div>
          <div className="bg-sky-50 -mx-2 -my-2 rounded-xl p-3 border border-sky-100">
            <div className="text-xs font-semibold uppercase tracking-wider text-sky-700">Grand Total Due</div>
            <div className="text-[11px] text-sky-600">कुल बाकी टोटल / કુલ બાકી ટોટલ</div>
            <div className={`mt-2 text-3xl font-heading font-bold tabular-nums ${
              data.grand_total_due > 0 ? "text-rose-600" : "text-emerald-700"
            }`} data-testid="khata-grand-total">
              {inr(data.grand_total_due)}
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}

function OrdersTab({ customer }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    api.get(`/customers/${customer.id}/orders`)
      .then((r) => setOrders(r.data))
      .finally(() => setLoading(false));
  }, [customer.id]);

  if (loading) return <div className="py-10 text-center text-slate-500">Loading…</div>;
  if (orders.length === 0)
    return <div className="py-10 text-center text-slate-500">No orders yet for this customer.</div>;
  return (
    <Card className="bg-white border-slate-200 rounded-xl overflow-hidden">
      <table className="w-full text-sm" data-testid="customer-orders-table">
        <thead className="bg-slate-50 text-slate-600">
          <tr>
            <th className="text-left px-5 py-3 font-semibold">Date</th>
            <th className="text-left px-5 py-3 font-semibold">Jars</th>
            <th className="text-left px-5 py-3 font-semibold">Amount</th>
            <th className="text-left px-5 py-3 font-semibold">Status</th>
            <th className="text-left px-5 py-3 font-semibold">Delivery Boy</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((o) => (
            <tr key={o.id} className="border-t border-slate-100">
              <td className="px-5 py-3 text-slate-600">{o.created_at.slice(0, 10)}</td>
              <td className="px-5 py-3 tabular-nums">{o.jar_quantity}</td>
              <td className="px-5 py-3 tabular-nums font-medium">{inr(o.total_amount)}</td>
              <td className="px-5 py-3"><StatusBadge status={o.status} /></td>
              <td className="px-5 py-3">{o.delivery_boy_name || "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

export default function CustomerDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const [customer, setCustomer] = useState(null);

  useEffect(() => {
    api.get(`/customers/${id}`)
      .then((r) => setCustomer(r.data))
      .catch(() => nav("/customers"));
  }, [id, nav]);

  if (!customer) return <div className="py-20 text-center text-slate-500">Loading…</div>;

  return (
    <div className="space-y-6" data-testid="customer-detail-page">
      <div>
        <Button variant="ghost" onClick={() => nav("/customers")} className="-ml-3 mb-3 no-print"
          data-testid="back-to-customers">
          <ArrowLeft className="h-4 w-4 mr-1" /> Back to Customers
        </Button>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-3xl font-heading font-bold text-slate-900 tracking-tight">
              {customer.name}
            </h1>
            <div className="flex flex-wrap items-center gap-4 mt-2 text-sm text-slate-600">
              <span className="inline-flex items-center gap-1"><Phone className="h-4 w-4 text-slate-400" /> {customer.phone}</span>
              <span className="inline-flex items-center gap-1"><MapPin className="h-4 w-4 text-slate-400" /> {customer.address}</span>
              <span className="inline-flex items-center gap-1"><Droplets className="h-4 w-4 text-slate-400" /> {customer.jar_quantity} × {inr(customer.price_per_jar)}</span>
              <span className="inline-flex items-center gap-1"><Calendar className="h-4 w-4 text-slate-400" /> {customer.delivery_schedule.replace("_", " ")}</span>
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">Current Balance Due</div>
            <div className={`text-2xl font-heading font-bold tabular-nums ${
              customer.balance_due > 0 ? "text-rose-600" : "text-emerald-700"
            }`}>
              {inr(customer.balance_due)}
            </div>
          </div>
        </div>
      </div>

      <Tabs defaultValue="khata">
        <TabsList className="bg-white border border-slate-200 no-print" data-testid="customer-tabs">
          <TabsTrigger value="khata" data-testid="tab-khata" className="gap-2">
            <BookOpen className="h-4 w-4" /> <L en="Monthly Khata" hi="मासिक खाता" gu="માસિક ખાતું" />
          </TabsTrigger>
          <TabsTrigger value="orders" data-testid="tab-orders" className="gap-2">
            <History className="h-4 w-4" /> <L en="Orders" hi="ऑर्डर" gu="ઓર્ડર" />
          </TabsTrigger>
          <TabsTrigger value="profile" data-testid="tab-profile" className="gap-2">
            <IndianRupee className="h-4 w-4" /> <L en="Profile" hi="विवरण" gu="વિગતો" />
          </TabsTrigger>
        </TabsList>

        <TabsContent value="khata" className="mt-6">
          <KhataTab customer={customer} />
        </TabsContent>
        <TabsContent value="orders" className="mt-6">
          <OrdersTab customer={customer} />
        </TabsContent>
        <TabsContent value="profile" className="mt-6">
          <Card className="p-6 bg-white border-slate-200 rounded-xl">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <div className="text-xs text-slate-500">Name</div>
                <div className="font-medium">{customer.name}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Phone</div>
                <div className="font-medium">{customer.phone}</div>
              </div>
              <div className="sm:col-span-2">
                <div className="text-xs text-slate-500">Address</div>
                <div className="font-medium">{customer.address}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Jars per delivery</div>
                <div className="font-medium">{customer.jar_quantity}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Price per jar</div>
                <div className="font-medium">{inr(customer.price_per_jar)}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Schedule</div>
                <div className="font-medium capitalize">{customer.delivery_schedule.replace("_", " ")}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Customer since</div>
                <div className="font-medium">{customer.created_at.slice(0, 10)}</div>
              </div>
            </div>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
