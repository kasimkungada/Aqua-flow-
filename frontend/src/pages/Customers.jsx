import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Search, Pencil, Trash2, Phone, MapPin, Share2 } from "lucide-react";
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
import { useBusiness } from "../context/BusinessContext";
import { paymentReminderMessage, openWhatsApp } from "../lib/whatsapp";
import { toast } from "sonner";

const EMPTY = {
  name: "", phone: "", address: "",
  jar_quantity: 1, price_per_jar: 40, delivery_schedule: "daily",
};

export default function Customers() {
  const { business } = useBusiness();
  const businessName = business?.business_name || "AquaFlow";
  const [rows, setRows] = useState([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const load = async (query = "") => {
    setLoading(true);
    try {
      const { data } = await api.get("/customers", { params: query ? { q: query } : {} });
      setRows(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);
  useEffect(() => {
    const t = setTimeout(() => load(q), 300);
    return () => clearTimeout(t);
  }, [q]);

  const openNew = () => {
    setEditing(null);
    setForm({
      ...EMPTY,
      price_per_jar: business?.default_price_per_jar ?? 40,
    });
    setOpen(true);
  };
  const openEdit = (c) => {
    setEditing(c);
    setForm({
      name: c.name, phone: c.phone, address: c.address,
      jar_quantity: c.jar_quantity, price_per_jar: c.price_per_jar,
      delivery_schedule: c.delivery_schedule,
    });
    setOpen(true);
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const body = {
        ...form,
        jar_quantity: Number(form.jar_quantity),
        price_per_jar: Number(form.price_per_jar),
      };
      if (editing) {
        await api.patch(`/customers/${editing.id}`, body);
        toast.success("Customer updated");
      } else {
        await api.post("/customers", body);
        toast.success("Customer added");
      }
      setOpen(false);
      load(q);
    } catch (e) {
      toast.error(formatApiError(e));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (c) => {
    if (!window.confirm(`Delete ${c.name}? This cannot be undone.`)) return;
    try {
      await api.delete(`/customers/${c.id}`);
      toast.success("Customer removed");
      load(q);
    } catch (e) {
      toast.error(formatApiError(e));
    }
  };

  return (
    <div className="space-y-6" data-testid="customers-page">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-3xl font-heading font-bold text-slate-900 tracking-tight">
            Customers <span className="text-slate-400 font-normal">(ग्राहक)</span>
          </h1>
          <p className="text-slate-600 mt-1">Manage your regulars — naam, pata, aur jar schedule.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button onClick={openNew} className="bg-sky-600 hover:bg-sky-700" data-testid="add-customer-button">
              <Plus className="h-4 w-4 mr-1" /> New Customer
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>{editing ? "Edit Customer" : "New Customer"}</DialogTitle>
            </DialogHeader>
            <form onSubmit={save} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2 sm:col-span-2">
                  <Label>Name / नाम</Label>
                  <Input required value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    data-testid="customer-name-input" />
                </div>
                <div className="space-y-2">
                  <Label>Phone / फ़ोन</Label>
                  <Input required value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    data-testid="customer-phone-input" />
                </div>
                <div className="space-y-2">
                  <Label>Schedule / समय</Label>
                  <Select value={form.delivery_schedule}
                    onValueChange={(v) => setForm({ ...form, delivery_schedule: v })}>
                    <SelectTrigger data-testid="customer-schedule-select"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="daily">Daily (रोज़)</SelectItem>
                      <SelectItem value="alternate">Alternate (एक दिन छोड़कर)</SelectItem>
                      <SelectItem value="weekly">Weekly (साप्ताहिक)</SelectItem>
                      <SelectItem value="on_demand">On Demand (मांग पर)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label>Address / पता</Label>
                  <Input required value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    data-testid="customer-address-input" />
                </div>
                <div className="space-y-2">
                  <Label>Jars per delivery</Label>
                  <Input type="number" min="1" required value={form.jar_quantity}
                    onChange={(e) => setForm({ ...form, jar_quantity: e.target.value })}
                    data-testid="customer-jars-input" />
                </div>
                <div className="space-y-2">
                  <Label>Price per jar (₹)</Label>
                  <Input type="number" min="0" step="0.5" required value={form.price_per_jar}
                    onChange={(e) => setForm({ ...form, price_per_jar: e.target.value })}
                    data-testid="customer-price-input" />
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={saving} className="bg-sky-600 hover:bg-sky-700"
                  data-testid="save-customer-button">
                  {saving ? "Saving…" : editing ? "Save changes" : "Add customer"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="p-4 bg-white border-slate-200 rounded-xl">
        <div className="relative">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input placeholder="Search name, phone or address…" value={q}
            onChange={(e) => setQ(e.target.value)} className="pl-9" data-testid="customer-search-input" />
        </div>
      </Card>

      <Card className="bg-white border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm" data-testid="customers-table">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="text-left px-5 py-3 font-semibold">Name</th>
                <th className="text-left px-5 py-3 font-semibold">Contact</th>
                <th className="text-left px-5 py-3 font-semibold">Schedule</th>
                <th className="text-left px-5 py-3 font-semibold">Jars</th>
                <th className="text-left px-5 py-3 font-semibold">Balance</th>
                <th className="text-right px-5 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr><td colSpan={6} className="px-5 py-10 text-center text-slate-500">Loading…</td></tr>
              )}
              {!loading && rows.length === 0 && (
                <tr><td colSpan={6} className="px-5 py-10 text-center text-slate-500">No customers found.</td></tr>
              )}
              {rows.map((c) => (
                <tr key={c.id} className="border-t border-slate-100 hover:bg-slate-50/50">
                  <td className="px-5 py-3">
                    <Link to={`/customers/${c.id}`} className="font-medium text-slate-900 hover:text-sky-700 hover:underline"
                      data-testid={`open-customer-${c.id}`}>
                      {c.name}
                    </Link>
                    <div className="text-xs text-slate-500 flex items-center gap-1">
                      <MapPin className="h-3 w-3" /> {c.address}
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-1 text-slate-700">
                      <Phone className="h-3.5 w-3.5 text-slate-400" /> {c.phone}
                    </div>
                  </td>
                  <td className="px-5 py-3 capitalize text-slate-700">{c.delivery_schedule.replace("_", " ")}</td>
                  <td className="px-5 py-3 tabular-nums">{c.jar_quantity} × {inr(c.price_per_jar)}</td>
                  <td className={`px-5 py-3 tabular-nums font-semibold ${c.balance_due > 0 ? "text-rose-600" : "text-emerald-700"}`}>
                    {inr(c.balance_due)}
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex gap-2 justify-end">
                      {c.balance_due > 0 && (
                        <Button size="sm" variant="outline" onClick={() => sendReminder(c)}
                          className="text-emerald-700 border-emerald-200 hover:bg-emerald-50"
                          data-testid={`remind-customer-${c.id}`}>
                          <Share2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                      <Button size="sm" variant="outline" onClick={() => openEdit(c)}
                        data-testid={`edit-customer-${c.id}`}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => remove(c)}
                        className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                        data-testid={`delete-customer-${c.id}`}>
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
