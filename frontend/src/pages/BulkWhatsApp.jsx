import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, Send, CheckCircle2, MessageSquare, Share2 } from "lucide-react";
import { api, inr, formatApiError } from "../lib/api";
import { Card } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { toast } from "sonner";

// Modes: "bills" | "reminders" | "delivery-confirms"
const MODE_LABEL = {
  bills: {
    title: "Send Monthly Bills",
    sub: "Send each customer's monthly bill via WhatsApp — one tap per send.",
    api: (q) => `/whatsapp/queue/bills?year=${q.year}&month=${q.month}`,
    metric: (item) => `${item.total_jars} jars · due ${inr(item.grand_total_due)}`,
  },
  reminders: {
    title: "Payment Reminders",
    sub: "Customers with outstanding dues. Tap Send to share via WhatsApp.",
    api: () => `/whatsapp/queue/reminders`,
    metric: (item) => `Due: ${inr(item.balance_due)}`,
  },
  "delivery-confirms": {
    title: "Today's Delivery Confirmations",
    sub: "Confirmations for orders delivered today.",
    api: (q) => `/whatsapp/queue/delivery-confirms${q?.date ? `?date=${q.date}` : ""}`,
    metric: (item) => `${item.jars} jars · ${inr(item.amount)}`,
  },
};

export default function BulkWhatsApp() {
  const location = useLocation();
  const nav = useNavigate();
  const search = new URLSearchParams(location.search);
  const mode = search.get("mode") || "bills";
  const queryDate = search.get("date");

  const cfg = MODE_LABEL[mode] || MODE_LABEL.bills;

  const now = new Date();
  const year = Number(search.get("year")) || now.getUTCFullYear();
  const month = Number(search.get("month")) || (now.getUTCMonth() + 1);

  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState([]);
  const [sent, setSent] = useState(new Set());
  const [extra, setExtra] = useState({});

  const load = async () => {
    setLoading(true);
    try {
      const url = cfg.api({ year, month, date: queryDate });
      const { data } = await api.get(url);
      setItems(data.queue || []);
      setExtra({ month_label: data.month_label, date: data.date });
    } catch (e) {
      toast.error(formatApiError(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [mode, year, month, queryDate]);

  const idOf = (it) => it.customer_id || it.order_id;

  const sendOne = (it) => {
    if (!it.wa_link) {
      toast.error("Phone missing for " + it.customer_name);
      return;
    }
    window.open(it.wa_link, "_blank");
    setSent((s) => new Set(s).add(idOf(it)));
  };

  const sendAll = async () => {
    if (items.length === 0) return;
    const remaining = items.filter((it) => !sent.has(idOf(it)) && it.wa_link);
    if (remaining.length === 0) {
      toast.info("All messages already sent");
      return;
    }
    if (!window.confirm(`Open ${remaining.length} WhatsApp tabs one-by-one?`)) return;
    for (const it of remaining) {
      window.open(it.wa_link, "_blank");
      setSent((s) => new Set(s).add(idOf(it)));
      // small delay so browser does not block multiple windows
      // eslint-disable-next-line no-await-in-loop
      await new Promise((r) => setTimeout(r, 350));
    }
  };

  const remainingCount = useMemo(
    () => items.filter((it) => !sent.has(idOf(it))).length,
    [items, sent]
  );

  const subtitle = mode === "bills"
    ? extra.month_label || `${year}-${String(month).padStart(2, "0")}`
    : mode === "delivery-confirms"
      ? extra.date || ""
      : "";

  return (
    <div className="space-y-6" data-testid="bulk-whatsapp-page">
      <div>
        <Button variant="ghost" onClick={() => nav(-1)} className="-ml-3 mb-2"
          data-testid="bulk-back">
          <ArrowLeft className="h-4 w-4 mr-1" /> Back
        </Button>
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-full px-2.5 py-1">
              <MessageSquare className="h-3.5 w-3.5" /> Bulk WhatsApp
            </div>
            <h1 className="mt-3 text-3xl font-heading font-bold text-slate-900 tracking-tight">
              {cfg.title}
            </h1>
            <p className="text-slate-600 mt-1">
              {cfg.sub}{subtitle ? ` · ${subtitle}` : ""}
            </p>
          </div>
          <Button onClick={sendAll} disabled={loading || remainingCount === 0}
            className="bg-emerald-600 hover:bg-emerald-700 text-white"
            data-testid="bulk-send-all">
            <Send className="h-4 w-4 mr-1" /> Send All ({remainingCount})
          </Button>
        </div>
      </div>

      {loading ? (
        <Card className="p-10 text-center text-slate-500 bg-white border-slate-200 rounded-xl">Loading…</Card>
      ) : items.length === 0 ? (
        <Card className="p-10 text-center bg-white border-slate-200 rounded-xl">
          <CheckCircle2 className="h-8 w-8 text-emerald-500 mx-auto" />
          <div className="mt-2 font-semibold text-slate-900">Nothing to send</div>
          <div className="text-sm text-slate-500">All messages are taken care of.</div>
        </Card>
      ) : (
        <Card className="bg-white border-slate-200 rounded-xl overflow-hidden">
          <ul className="divide-y divide-slate-100" data-testid="bulk-queue">
            {items.map((it) => {
              const id = idOf(it);
              const isSent = sent.has(id);
              return (
                <li key={id} className="px-5 py-3 flex items-center gap-3" data-testid={`bulk-item-${id}`}>
                  <div className="min-w-0 flex-1">
                    <div className="font-medium text-slate-900 truncate">{it.customer_name}</div>
                    <div className="text-xs text-slate-500 truncate">
                      {it.phone}{it.area ? ` · ${it.area}` : ""}
                    </div>
                    <div className="text-xs text-slate-600 mt-0.5">{cfg.metric(it)}</div>
                  </div>
                  <Button
                    size="sm"
                    variant={isSent ? "outline" : "default"}
                    className={isSent ? "" : "bg-emerald-600 hover:bg-emerald-700 text-white"}
                    onClick={() => sendOne(it)}
                    disabled={!it.wa_link}
                    data-testid={`bulk-send-${id}`}
                  >
                    {isSent ? <><CheckCircle2 className="h-4 w-4 mr-1" /> Sent</> : <><Share2 className="h-4 w-4 mr-1" /> Send</>}
                  </Button>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </div>
  );
}
