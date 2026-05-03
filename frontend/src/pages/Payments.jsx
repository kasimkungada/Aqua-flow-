import { useEffect, useMemo, useState } from "react";
import { Plus, Wallet, IndianRupee } from "lucide-react";
import { api, inr, formatApiError } from "../lib/api";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Card } from "../components/ui/card";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "../components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "../components/ui/select";
import { toast } from "sonner";

export default function Payments() {
  const [payments, setPayments] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ customer_id: "", amount: "", mode: "cash", note: "" });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [p, c] = await Promise.all([api.get("/payments"), api.get("/customers")]);
      setPayments(p.data); setCustomers(c.data);
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const totals = useMemo(() => {
    const now = new Date();
    const month = now.toISOString().slice(0, 7);
    let monthTotal = 0, allTotal = 0, cashTotal = 0, onlineTotal = 0;
    payments.forEach((p) => {
      allTotal += p.amount;
      if (p.created_at.startsWith(month)) monthTotal += p.amount;
      if (p.mode === "cash") cashTotal += p.amount;
      else onlineTotal += p.amount;
    });
    const outstanding = customers.reduce((s, c) => s + (c.balance_due || 0), 0);
    return { monthTotal, allTotal, cashTotal, onlineTotal, outstanding };
  }, [payments, customers]);

  const save = async (e) => {
    e.preventDefault();
    if (!form.customer_id) return toast.error("Select customer");
    setSaving(true);
    try {
      await api.post("/payments", {
        customer_id: form.customer_id,
        amount: Number(form.amount),
        mode: form.mode,
        note: form.note,
      });
      toast.success("Payment recorded");
      setOpen(false);
      setForm({ customer_id: "", amount: "", mode: "cash", note: "" });
      load();
    } catch (e) { toast.error(formatApiError(e)); }
    finally { setSaving(false); }
  };

  return (
    <div className="space-y-6" data-testid="payments-page">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-3xl font-heading font-bold text-slate-900 tracking-tight">
            Payments <span className="text-slate-400 font-normal">(खाता)</span>
          </h1>
          <p className="text-slate-600 mt-1">Record cash & online payments, track dues & monthly revenue.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-sky-600 hover:bg-sky-700" data-testid="record-payment-button">
              <Plus className="h-4 w-4 mr-1" /> Record Payment
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Record Payment</DialogTitle></DialogHeader>
            <form onSubmit={save} className="space-y-4">
              <div className="space-y-2">
                <Label>Customer</Label>
                <Select value={form.customer_id} onValueChange={(v) => setForm({ ...form, customer_id: v })}>
                  <SelectTrigger data-testid="payment-customer-select"><SelectValue placeholder="Select customer" /></SelectTrigger>
                  <SelectContent>
                    {customers.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name} — due {inr(c.balance_due)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Amount (₹)</Label>
                  <Input type="number" min="1" step="0.5" required value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: e.target.value })}
                    data-testid="payment-amount-input" />
                </div>
                <div className="space-y-2">
                  <Label>Mode</Label>
                  <Select value={form.mode} onValueChange={(v) => setForm({ ...form, mode: v })}>
                    <SelectTrigger data-testid="payment-mode-select"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="cash">Cash (नकद)</SelectItem>
                      <SelectItem value="online">Online (UPI/Bank)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Note</Label>
                <Input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })}
                  placeholder="Optional" data-testid="payment-note-input" />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={saving} className="bg-sky-600 hover:bg-sky-700"
                  data-testid="save-payment-button">
                  {saving ? "Saving…" : "Save"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5 bg-white border-slate-200 rounded-xl" data-testid="stat-monthly-collection">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">This Month</div>
          <div className="text-[11px] text-slate-400">इस महीने</div>
          <div className="mt-4 flex items-center gap-2">
            <IndianRupee className="h-5 w-5 text-emerald-600" />
            <span className="text-2xl font-heading font-bold text-slate-900">{inr(totals.monthTotal)}</span>
          </div>
        </Card>
        <Card className="p-5 bg-white border-slate-200 rounded-xl" data-testid="stat-outstanding">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">Outstanding</div>
          <div className="text-[11px] text-slate-400">बकाया</div>
          <div className="mt-4 text-2xl font-heading font-bold text-rose-600">{inr(totals.outstanding)}</div>
        </Card>
        <Card className="p-5 bg-white border-slate-200 rounded-xl">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">Cash Total</div>
          <div className="mt-4 text-2xl font-heading font-bold text-slate-900">{inr(totals.cashTotal)}</div>
        </Card>
        <Card className="p-5 bg-white border-slate-200 rounded-xl">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">Online Total</div>
          <div className="mt-4 text-2xl font-heading font-bold text-slate-900">{inr(totals.onlineTotal)}</div>
        </Card>
      </div>

      <Card className="bg-white border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <Wallet className="h-4 w-4 text-sky-600" />
          <div className="font-heading font-semibold">Payment History</div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm" data-testid="payments-table">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="text-left px-5 py-3 font-semibold">Date</th>
                <th className="text-left px-5 py-3 font-semibold">Customer</th>
                <th className="text-left px-5 py-3 font-semibold">Mode</th>
                <th className="text-left px-5 py-3 font-semibold">Note</th>
                <th className="text-right px-5 py-3 font-semibold">Amount</th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={5} className="px-5 py-10 text-center text-slate-500">Loading…</td></tr>}
              {!loading && payments.length === 0 && (
                <tr><td colSpan={5} className="px-5 py-10 text-center text-slate-500">No payments yet.</td></tr>
              )}
              {payments.map((p) => (
                <tr key={p.id} className="border-t border-slate-100 hover:bg-slate-50/50">
                  <td className="px-5 py-3 text-slate-600">{p.created_at.slice(0, 10)}</td>
                  <td className="px-5 py-3 font-medium">{p.customer_name}</td>
                  <td className="px-5 py-3 capitalize">{p.mode}</td>
                  <td className="px-5 py-3 text-slate-600">{p.note || "—"}</td>
                  <td className="px-5 py-3 text-right font-semibold tabular-nums text-emerald-700">
                    {inr(p.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
