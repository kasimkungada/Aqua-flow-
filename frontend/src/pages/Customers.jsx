import { useCallback, useEffect, useState } from "react";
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
  name: "", phone: "", address: "", area: "",
  jar_quantity: 1, price_per_jar: 40, delivery_schedule: "daily",
};

export default function Customers() {
  const { business } = useBusiness();
  const businessName = business?.business_name || "AquaFlow";
  const [rows, setRows] = useState([]);
  const [allAreas, setAllAreas] = useState([]);
  const [q, setQ] = useState("");
  const [areaFilter, setAreaFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const loadAreas = useCallback(async () => {
    try {
      const { data } = await api.get("/customers/areas");
      setAllAreas(data);
    } catch (err) {
      console.warn("[customers] failed to load areas:", err?.message || err);
    }
  }, []);

  const load = useCallback(async (query = "", area = "all") => {
    setLoading(true);
    try {
      const params = {};
      if (query) params.q = query;
      if (area && area !== "all") params.area = area;
      const { data } = await api.get("/customers", { params });
      setRows(data);
    } catch (err) {
      console.warn("[customers] failed to load list:", err?.message || err);
      toast.error(formatApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial fetch
  useEffect(() => {
    load("", "all");
    loadAreas();
  }, [load, loadAreas]);

  // Debounced reload when search/area filter changes
  useEffect(() => {
    const t = setTimeout(() => load(q, areaFilter), 300);
    return () => clearTimeout(t);
  }, [q, areaFilter, load]);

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
      name: c.name, phone: c.phone, address: c.address, area: c.area || "",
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
      load(q, areaFilter);
      loadAreas();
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
      load(q, areaFilter);
    } catch (e) {
      toast.error(formatApiError(e));
    }
  };

  const sendReminder = (c) => {
    const text = paymentReminderMessage({
      businessName,
      customerName: c.name,
      dueAmount: c.balance_due,
    });
    if (!openWhatsApp(c.phone, text)) toast.error("Phone number missing");
  };

  return (
    <div className="space-y-6" data-testid="customers-page">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-3xl font-heading font-bold text-slate-900 tracking-tight">
            Customers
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
                  <Label>Phone</Label>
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
                <div className="space-y-2 sm:col-span-2">
                  <Label>Area / Zone — इलाका / झोन *</Label>
                  <Input required value={form.area}
                    onChange={(e) => setForm({ ...form, area: e.target.value })}
                    placeholder="e.g. Gandhi Nagar, Satellite, Sector 5"
                    data-testid="customer-area-input" />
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

      <Card className="p-4 bg-white border-slate-200 rounded-xl space-y-3">
        <div className="relative">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input placeholder="Search name, phone, address or area…" value={q}
            onChange={(e) => setQ(e.target.value)} className="pl-9" data-testid="customer-search-input" />
        </div>
        <AreaFilterBar value={areaFilter} onChange={setAreaFilter} areas={allAreas} />
      </Card>

      <GroupedCustomers
        rows={rows}
        loading={loading}
        onEdit={openEdit}
        onDelete={remove}
        onReminder={sendReminder}
      />
    </div>
  );
}

function AreaFilterBar({ value, onChange, areas }) {
  return (
    <div className="flex flex-wrap gap-2" data-testid="area-filter-bar">
      <FilterPill active={value === "all"} onClick={() => onChange("all")} testId="area-pill-all">
        All
      </FilterPill>
      {(areas || []).map((a) => (
        <FilterPill key={a} active={value === a} onClick={() => onChange(a)} testId={`area-pill-${a}`}>
          {a}
        </FilterPill>
      ))}
    </div>
  );
}

function FilterPill({ active, onClick, children, testId }) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-testid={testId}
      className={`text-sm px-3 py-1.5 rounded-full border transition-colors ${
        active
          ? "bg-sky-600 text-white border-sky-600 hover:bg-sky-700"
          : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
      }`}
    >
      {children}
    </button>
  );
}

function GroupedCustomers({ rows, loading, onEdit, onDelete, onReminder }) {
  if (loading) {
    return (
      <Card className="p-10 text-center bg-white border-slate-200 rounded-xl text-slate-500">Loading…</Card>
    );
  }
  if (rows.length === 0) {
    return (
      <Card className="p-10 text-center bg-white border-slate-200 rounded-xl text-slate-500">
        No customers found.
      </Card>
    );
  }
  // Group by area
  const groups = new Map();
  rows.forEach((c) => {
    const a = (c.area || "").trim() || "Unassigned";
    if (!groups.has(a)) groups.set(a, []);
    groups.get(a).push(c);
  });
  const ordered = Array.from(groups.entries()).sort(([a], [b]) => {
    if (a === "Unassigned") return 1;
    if (b === "Unassigned") return -1;
    return a.localeCompare(b);
  });

  return (
    <div className="space-y-5" data-testid="customers-grouped">
      {ordered.map(([area, items]) => (
        <Card key={area} className="bg-white border-slate-200 rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100 bg-slate-50/70"
            data-testid={`area-group-${area}`}>
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-sky-600" />
              <div className="font-heading font-semibold text-slate-900">{area}</div>
            </div>
            <span className="text-xs font-medium bg-sky-100 text-sky-700 px-2 py-0.5 rounded-full">
              {items.length} {items.length === 1 ? "customer" : "customers"}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm" data-testid={`customers-table-${area}`}>
              <thead className="bg-white text-slate-600">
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
                {items.map((c) => (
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
                          <Button size="sm" variant="outline" onClick={() => onReminder(c)}
                            className="text-emerald-700 border-emerald-200 hover:bg-emerald-50"
                            data-testid={`remind-customer-${c.id}`}>
                            <Share2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                        <Button size="sm" variant="outline" onClick={() => onEdit(c)}
                          data-testid={`edit-customer-${c.id}`}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => onDelete(c)}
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
      ))}
    </div>
  );
}
