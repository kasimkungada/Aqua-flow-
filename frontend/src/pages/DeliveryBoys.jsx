import { useEffect, useState } from "react";
import { Plus, Trash2, UserRound, Phone, MapPin } from "lucide-react";
import { api, formatApiError } from "../lib/api";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Card } from "../components/ui/card";
import { Switch } from "../components/ui/switch";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "../components/ui/dialog";
import { toast } from "sonner";

export default function DeliveryBoys() {
  const [rows, setRows] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", area: "", active: true });
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/delivery-boys");
      setRows(data);
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/delivery-boys", form);
      toast.success("Delivery staff added");
      setOpen(false);
      setForm({ name: "", phone: "", area: "", active: true });
      load();
    } catch (e) { toast.error(formatApiError(e)); }
    finally { setSaving(false); }
  };

  const toggleActive = async (b) => {
    try {
      await api.patch(`/delivery-boys/${b.id}`, { active: !b.active });
      load();
    } catch (e) { toast.error(formatApiError(e)); }
  };

  const remove = async (b) => {
    if (!window.confirm(`Remove ${b.name}?`)) return;
    try {
      await api.delete(`/delivery-boys/${b.id}`);
      toast.success("Removed");
      load();
    } catch (e) { toast.error(formatApiError(e)); }
  };

  return (
    <div className="space-y-6" data-testid="delivery-boys-page">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-3xl font-heading font-bold text-slate-900 tracking-tight">
            Delivery Staff <span className="text-slate-400 font-normal">(डिलीवरी वाले)</span>
          </h1>
          <p className="text-slate-600 mt-1">Manage your delivery team — add, assign areas, toggle active status.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-sky-600 hover:bg-sky-700" data-testid="add-delivery-boy-button">
              <Plus className="h-4 w-4 mr-1" /> Add Staff
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>New Delivery Staff</DialogTitle></DialogHeader>
            <form onSubmit={save} className="space-y-4">
              <div className="space-y-2">
                <Label>Name</Label>
                <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                  data-testid="boy-name-input" />
              </div>
              <div className="space-y-2">
                <Label>Phone</Label>
                <Input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  data-testid="boy-phone-input" />
              </div>
              <div className="space-y-2">
                <Label>Area / इलाका</Label>
                <Input required value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })}
                  data-testid="boy-area-input" />
              </div>
              <div className="flex items-center justify-between bg-slate-50 rounded-lg px-3 py-2 border border-slate-200">
                <div>
                  <Label>Active</Label>
                  <div className="text-xs text-slate-500">Staff is available for new deliveries.</div>
                </div>
                <Switch checked={form.active} onCheckedChange={(v) => setForm({ ...form, active: v })}
                  data-testid="boy-active-switch" />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={saving} className="bg-sky-600 hover:bg-sky-700"
                  data-testid="save-boy-button">
                  {saving ? "Saving…" : "Add"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <div className="py-20 text-center text-slate-500">Loading…</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" data-testid="delivery-boys-grid">
          {rows.length === 0 && (
            <Card className="p-10 text-center col-span-full text-slate-500 bg-white border-slate-200 rounded-xl">
              No delivery staff yet. Add one to start assigning orders.
            </Card>
          )}
          {rows.map((b) => (
            <Card key={b.id} className="p-5 bg-white border-slate-200 rounded-xl hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-11 w-11 rounded-full bg-sky-100 text-sky-700 flex items-center justify-center">
                    <UserRound className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="font-heading font-semibold text-slate-900">{b.name}</div>
                    <div className="flex items-center gap-1 text-sm text-slate-500">
                      <Phone className="h-3.5 w-3.5" /> {b.phone}
                    </div>
                  </div>
                </div>
                <Switch checked={b.active} onCheckedChange={() => toggleActive(b)}
                  data-testid={`toggle-active-${b.id}`} />
              </div>
              <div className="mt-3 flex items-center gap-1 text-sm text-slate-600">
                <MapPin className="h-4 w-4 text-slate-400" /> {b.area}
              </div>
              <div className="mt-4 flex items-center justify-between">
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                  b.active ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"
                }`}>
                  {b.active ? "Active" : "Inactive"}
                </span>
                <Button size="sm" variant="outline" onClick={() => remove(b)}
                  className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                  data-testid={`delete-boy-${b.id}`}>
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
