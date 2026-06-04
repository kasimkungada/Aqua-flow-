import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, CheckCircle2, Truck, Trash2 } from "lucide-react";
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
import {
  Tabs, TabsList, TabsTrigger,
} from "../components/ui/tabs";
import StatusBadge from "../components/StatusBadge";
import { toast } from "sonner";

const STATUSES = ["all", "pending", "dispatched", "delivered", "cancelled"];

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [boys, setBoys] = useState([]);
  const [areaStaff, setAreaStaff] = useState({});
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ customer_id: "", jar_quantity: 1, delivery_boy_id: "", notes: "" });
  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(async (s = status) => {
    setLoading(true);
    try {
      const params = s === "all" ? {} : { status: s };
      const [o, c, b, as] = await Promise.all([
        api.get("/orders", { params }),
        api.get("/customers"),
        api.get("/delivery-boys"),
        api.get("/area-staff"),
      ]);
      setOrders(o.data); setCustomers(c.data); setBoys(b.data); setAreaStaff(as.data || {});
    } catch (err) {
      console.warn("[orders] load failed:", err?.message || err);
      toast.error(formatApiError(err));
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => { loadAll(status); }, [status, loadAll]);

  // O(N) customer lookup table — memoised so the lookup is O(1) per call.
  const customersById = useMemo(() => {
    const map = new Map();
    for (const c of customers) map.set(c.id, c);
    return map;
  }, [customers]);

  // helper: default boy id for the given customer based on area-staff mapping
  const defaultBoyForCustomer = useCallback((customer_id) => {
    const c = customersById.get(customer_id);
    if (!c || !c.area) return "none";
    const match = areaStaff[c.area];
    return match?.boy_id || "none";
  }, [customersById, areaStaff]);

  const openNew = () => {
    const firstCust = customers[0]?.id || "";
    setForm({
      customer_id: firstCust,
      jar_quantity: 1,
      delivery_boy_id: defaultBoyForCustomer(firstCust),
      notes: "",
    });
    setOpen(true);
  };

  const onCustomerChange = (v) => {
    setForm((f) => ({
      ...f,
      customer_id: v,
      // reset boy selection to area default whenever customer changes
      delivery_boy_id: defaultBoyForCustomer(v),
    }));
  };

  const save = async (e) => {
    e.preventDefault();
    if (!form.customer_id) return toast.error("Select a customer");
    setSaving(true);
    try {
      await api.post("/orders", {
        customer_id: form.customer_id,
        jar_quantity: Number(form.jar_quantity),
        delivery_boy_id: form.delivery_boy_id && form.delivery_boy_id !== "none" ? form.delivery_boy_id : null,
        notes: form.notes,
      });
      toast.success("Order created");
      setOpen(false);
      loadAll(status);
    } catch (e) {
      toast.error(formatApiError(e));
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (o, newStatus) => {
    try {
      await api.patch(`/orders/${o.id}`, { status: newStatus });
      toast.success(`Order marked ${newStatus}`);
      loadAll(status);
    } catch (e) {
      toast.error(formatApiError(e));
    }
  };

  const assignBoy = async (o, boyId) => {
    try {
      await api.patch(`/orders/${o.id}`, { delivery_boy_id: boyId });
      toast.success("Delivery boy assigned");
      loadAll(status);
    } catch (e) {
      toast.error(formatApiError(e));
    }
  };

  const remove = async (o) => {
    if (!window.confirm("Delete this order?")) return;
    try {
      await api.delete(`/orders/${o.id}`);
      toast.success("Order removed");
      loadAll(status);
    } catch (e) {
      toast.error(formatApiError(e));
    }
  };

  return (
    <div className="space-y-6" data-testid="orders-page">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-3xl font-heading font-bold text-slate-900 tracking-tight">
            Orders
          </h1>
          <p className="text-slate-600 mt-1">Create, assign & track every jar delivery.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button onClick={openNew} className="bg-sky-600 hover:bg-sky-700" data-testid="new-order-button">
              <Plus className="h-4 w-4 mr-1" /> New Order
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New Order</DialogTitle>
            </DialogHeader>
            <form onSubmit={save} className="space-y-4">
              <div className="space-y-2">
                <Label>Customer</Label>
                <Select value={form.customer_id} onValueChange={onCustomerChange}>
                  <SelectTrigger data-testid="order-customer-select"><SelectValue placeholder="Select a customer" /></SelectTrigger>
                  <SelectContent>
                    {customers.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name} — {c.phone}{c.area ? ` · ${c.area}` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {(() => {
                  const c = customers.find((x) => x.id === form.customer_id);
                  const a = c?.area;
                  const match = a && areaStaff[a];
                  if (match) return (
                    <div className="text-xs text-sky-700 bg-sky-50 border border-sky-100 rounded-md px-2 py-1 inline-flex items-center gap-1"
                      data-testid="auto-assign-hint">
                      Auto-assigning <span className="font-semibold">{match.boy_name}</span> for area <span className="font-semibold">{a}</span>
                    </div>
                  );
                  if (a) return (
                    <div className="text-xs text-amber-700 bg-amber-50 border border-amber-100 rounded-md px-2 py-1 inline-flex items-center gap-1"
                      data-testid="no-auto-assign-hint">
                      No active staff for area <span className="font-semibold">{a}</span> — assign manually.
                    </div>
                  );
                  return null;
                })()}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Jars</Label>
                  <Input type="number" min="1" value={form.jar_quantity}
                    onChange={(e) => setForm({ ...form, jar_quantity: e.target.value })}
                    data-testid="order-jars-input" />
                </div>
                <div className="space-y-2">
                  <Label>Delivery Boy</Label>
                  <Select value={form.delivery_boy_id || "none"} onValueChange={(v) => setForm({ ...form, delivery_boy_id: v })}>
                    <SelectTrigger data-testid="order-boy-select"><SelectValue placeholder="Unassigned" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Unassigned</SelectItem>
                      {boys.filter((b) => b.active).map((b) => (
                        <SelectItem key={b.id} value={b.id}>{b.name} ({b.area})</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Notes</Label>
                <Input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Optional — e.g. morning delivery, gate code" data-testid="order-notes-input" />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={saving} className="bg-sky-600 hover:bg-sky-700" data-testid="save-order-button">
                  {saving ? "Creating…" : "Create Order"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs value={status} onValueChange={setStatus}>
        <TabsList className="bg-white border border-slate-200" data-testid="orders-status-tabs">
          {STATUSES.map((s) => (
            <TabsTrigger key={s} value={s} data-testid={`tab-${s}`} className="capitalize">{s}</TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <Card className="bg-white border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm" data-testid="orders-table">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="text-left px-5 py-3 font-semibold">Customer</th>
                <th className="text-left px-5 py-3 font-semibold">Jars</th>
                <th className="text-left px-5 py-3 font-semibold">Amount</th>
                <th className="text-left px-5 py-3 font-semibold">Status</th>
                <th className="text-left px-5 py-3 font-semibold">Delivery Boy</th>
                <th className="text-right px-5 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr><td colSpan={6} className="px-5 py-10 text-center text-slate-500">Loading…</td></tr>
              )}
              {!loading && orders.length === 0 && (
                <tr><td colSpan={6} className="px-5 py-10 text-center text-slate-500">No orders.</td></tr>
              )}
              {orders.map((o) => (
                <tr key={o.id} className="border-t border-slate-100 hover:bg-slate-50/50">
                  <td className="px-5 py-3">
                    <div className="font-medium text-slate-900">{o.customer_name}</div>
                    <div className="text-xs text-slate-500">{o.customer_phone} · {o.customer_address}</div>
                  </td>
                  <td className="px-5 py-3 tabular-nums">{o.jar_quantity}</td>
                  <td className="px-5 py-3 tabular-nums font-medium">{inr(o.total_amount)}</td>
                  <td className="px-5 py-3"><StatusBadge status={o.status} /></td>
                  <td className="px-5 py-3">
                    <Select value={o.delivery_boy_id || "none"} onValueChange={(v) => assignBoy(o, v === "none" ? null : v)}>
                      <SelectTrigger className="h-8 w-[180px]" data-testid={`assign-boy-${o.id}`}>
                        <SelectValue placeholder="Assign" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Unassigned</SelectItem>
                        {boys.filter((b) => b.active).map((b) => (
                          <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex gap-2 justify-end">
                      {o.status === "pending" && (
                        <Button size="sm" variant="outline" onClick={() => updateStatus(o, "dispatched")}
                          data-testid={`dispatch-${o.id}`}>
                          <Truck className="h-3.5 w-3.5 mr-1" /> Dispatch
                        </Button>
                      )}
                      {o.status !== "delivered" && o.status !== "cancelled" && (
                        <Button size="sm" onClick={() => updateStatus(o, "delivered")}
                          className="bg-emerald-600 hover:bg-emerald-700" data-testid={`deliver-${o.id}`}>
                          <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Deliver
                        </Button>
                      )}
                      <Button size="sm" variant="outline" onClick={() => remove(o)}
                        className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                        data-testid={`delete-order-${o.id}`}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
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
