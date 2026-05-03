import { useEffect, useState } from "react";
import { Package, AlertTriangle, Droplets, Save, Plus, Minus } from "lucide-react";
import { api, formatApiError } from "../lib/api";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Card } from "../components/ui/card";
import { toast } from "sonner";

export default function Inventory() {
  const [inv, setInv] = useState(null);
  const [form, setForm] = useState({ full_jars: 0, empty_jars: 0, low_stock_threshold: 20 });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const { data } = await api.get("/inventory");
    setInv(data);
    setForm({
      full_jars: data.full_jars,
      empty_jars: data.empty_jars,
      low_stock_threshold: data.low_stock_threshold,
    });
  };

  useEffect(() => { load(); }, []);

  const save = async () => {
    setSaving(true);
    try {
      const { data } = await api.patch("/inventory", {
        full_jars: Number(form.full_jars),
        empty_jars: Number(form.empty_jars),
        low_stock_threshold: Number(form.low_stock_threshold),
      });
      setInv(data);
      toast.success("Inventory updated");
    } catch (e) { toast.error(formatApiError(e)); }
    finally { setSaving(false); }
  };

  const adjust = (field, delta) =>
    setForm((f) => ({ ...f, [field]: Math.max(0, Number(f[field]) + delta) }));

  if (!inv) return <div className="py-20 text-center text-slate-500">Loading…</div>;
  const low = inv.full_jars <= inv.low_stock_threshold;

  return (
    <div className="space-y-6" data-testid="inventory-page">
      <div>
        <h1 className="text-3xl font-heading font-bold text-slate-900 tracking-tight">
          Inventory <span className="text-slate-400 font-normal">(स्टॉक)</span>
        </h1>
        <p className="text-slate-600 mt-1">Track full jars, returned empties, and avoid stockouts.</p>
      </div>

      {low && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-xl p-4 flex items-start gap-3"
          data-testid="inventory-low-alert">
          <AlertTriangle className="h-5 w-5 mt-0.5" />
          <div>
            <div className="font-semibold">Low Stock Alert / कम स्टॉक</div>
            <div className="text-sm">
              Full jars ({inv.full_jars}) are at or below the threshold ({inv.low_stock_threshold}). Refill soon.
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-6 bg-white border-slate-200 rounded-xl" data-testid="full-jars-card">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">Full Jars</div>
              <div className="text-[11px] text-slate-400">भरे जार</div>
            </div>
            <div className="h-10 w-10 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center">
              <Droplets className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-3">
            <Button variant="outline" size="icon" onClick={() => adjust("full_jars", -1)}
              data-testid="full-jars-minus"><Minus className="h-4 w-4" /></Button>
            <Input type="number" min="0" value={form.full_jars}
              onChange={(e) => setForm({ ...form, full_jars: e.target.value })}
              className="text-center text-2xl font-heading font-bold h-12"
              data-testid="full-jars-input" />
            <Button variant="outline" size="icon" onClick={() => adjust("full_jars", 1)}
              data-testid="full-jars-plus"><Plus className="h-4 w-4" /></Button>
          </div>
        </Card>

        <Card className="p-6 bg-white border-slate-200 rounded-xl" data-testid="empty-jars-card">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">Empty Jars</div>
              <div className="text-[11px] text-slate-400">खाली जार (वापस आए)</div>
            </div>
            <div className="h-10 w-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
              <Package className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-3">
            <Button variant="outline" size="icon" onClick={() => adjust("empty_jars", -1)}
              data-testid="empty-jars-minus"><Minus className="h-4 w-4" /></Button>
            <Input type="number" min="0" value={form.empty_jars}
              onChange={(e) => setForm({ ...form, empty_jars: e.target.value })}
              className="text-center text-2xl font-heading font-bold h-12"
              data-testid="empty-jars-input" />
            <Button variant="outline" size="icon" onClick={() => adjust("empty_jars", 1)}
              data-testid="empty-jars-plus"><Plus className="h-4 w-4" /></Button>
          </div>
        </Card>
      </div>

      <Card className="p-6 bg-white border-slate-200 rounded-xl">
        <div className="flex flex-col sm:flex-row sm:items-end gap-4">
          <div className="flex-1 space-y-2">
            <Label>Low Stock Threshold / न्यूनतम सीमा</Label>
            <Input type="number" min="0" value={form.low_stock_threshold}
              onChange={(e) => setForm({ ...form, low_stock_threshold: e.target.value })}
              data-testid="threshold-input" />
            <div className="text-xs text-slate-500">
              You will get an alert when full jars go at or below this value.
            </div>
          </div>
          <Button onClick={save} disabled={saving} className="bg-sky-600 hover:bg-sky-700 h-11"
            data-testid="save-inventory-button">
            <Save className="h-4 w-4 mr-1" /> {saving ? "Saving…" : "Save Changes"}
          </Button>
        </div>
        <div className="mt-4 text-xs text-slate-500">
          Last updated: {new Date(inv.updated_at).toLocaleString()}
        </div>
      </Card>
    </div>
  );
}
