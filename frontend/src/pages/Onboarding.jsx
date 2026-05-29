import { useState } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import { Droplets, Upload, ImageIcon, X } from "lucide-react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Card } from "../components/ui/card";
import { useBusiness } from "../context/BusinessContext";
import { useAuth } from "../context/AuthContext";
import { formatApiError } from "../lib/api";
import { toast } from "sonner";

const MAX_LOGO_BYTES = 1_000_000; // ~1MB

export default function Onboarding() {
  const { user, ready } = useAuth();
  const { business, bizReady, save } = useBusiness();
  const nav = useNavigate();
  const [form, setForm] = useState({
    business_name: "",
    owner_name: "",
    phone: "",
    city: "",
    default_price_per_jar: 40,
    logo_data_url: "",
  });
  const [saving, setSaving] = useState(false);
  const [logoPreview, setLogoPreview] = useState("");

  if (ready && !user) return <Navigate to="/login" replace />;
  if (bizReady && business) return <Navigate to="/" replace />;

  const onFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_LOGO_BYTES) {
      toast.error("Logo too large (max 1 MB)");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      setLogoPreview(dataUrl);
      setForm((f) => ({ ...f, logo_data_url: dataUrl }));
    };
    reader.readAsDataURL(file);
  };

  const clearLogo = () => {
    setLogoPreview("");
    setForm((f) => ({ ...f, logo_data_url: "" }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await save({
        ...form,
        default_price_per_jar: Number(form.default_price_per_jar) || 40,
      });
      toast.success("Business profile saved");
      nav("/");
    } catch (err) {
      toast.error(formatApiError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen water-gradient flex items-center justify-center p-4 sm:p-8">
      <Card className="w-full max-w-2xl bg-white border-slate-200 rounded-2xl shadow-lg p-6 sm:p-10"
        data-testid="onboarding-page">
        <div className="flex items-center gap-3 mb-2">
          <div className="h-11 w-11 rounded-2xl bg-sky-600 text-white flex items-center justify-center shadow-sm">
            <Droplets className="h-6 w-6" />
          </div>
          <div>
            <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold">Welcome</div>
            <div className="font-heading text-xl font-bold text-slate-900">Set up your business</div>
          </div>
        </div>
        <p className="text-slate-600 mt-2">
          Tell us about your water business — we'll personalise the app, bills, and WhatsApp messages.
          <span className="block text-sm text-slate-500 mt-1">अपना व्यवसाय बताएं — हम बिल और मैसेज आपके नाम से भेजेंगे।</span>
        </p>

        <form onSubmit={submit} className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-5" data-testid="onboarding-form">
          <div className="space-y-2 sm:col-span-2">
            <Label>Business Name / व्यवसाय का नाम</Label>
            <Input required value={form.business_name}
              onChange={(e) => setForm({ ...form, business_name: e.target.value })}
              placeholder="e.g. Suhana Water Supply"
              data-testid="biz-name-input" className="h-11" />
          </div>
          <div className="space-y-2">
            <Label>Owner Name / मालिक का नाम</Label>
            <Input required value={form.owner_name}
              onChange={(e) => setForm({ ...form, owner_name: e.target.value })}
              data-testid="biz-owner-input" className="h-11" />
          </div>
          <div className="space-y-2">
            <Label>Phone Number / फ़ोन नंबर</Label>
            <Input required value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="10-digit mobile"
              data-testid="biz-phone-input" className="h-11" />
          </div>
          <div className="space-y-2">
            <Label>City / Area — शहर / इलाका</Label>
            <Input required value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              data-testid="biz-city-input" className="h-11" />
          </div>
          <div className="space-y-2">
            <Label>Default Price per Jar (₹) — प्रति जार</Label>
            <Input type="number" min="1" step="0.5" required value={form.default_price_per_jar}
              onChange={(e) => setForm({ ...form, default_price_per_jar: e.target.value })}
              data-testid="biz-price-input" className="h-11" />
          </div>

          <div className="sm:col-span-2 space-y-2">
            <Label>UPI ID (optional) — UPI आईडी</Label>
            <Input value={form.upi_id} onChange={(e) => setForm({ ...form, upi_id: e.target.value })}
              placeholder="yourname@okaxis"
              data-testid="biz-upi-input" className="h-11" />
            <div className="text-xs text-slate-500">Used in WhatsApp bills as a "Pay Now" link. Leave blank to skip.</div>
          </div>

          <div className="sm:col-span-2 space-y-2">
            <Label>Business Logo (optional) — लोगो</Label>
            <div className="flex items-center gap-4">
              <div className="h-20 w-20 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center overflow-hidden">
                {logoPreview ? (
                  <img src={logoPreview} alt="logo preview" className="h-full w-full object-cover" />
                ) : (
                  <ImageIcon className="h-6 w-6 text-slate-400" />
                )}
              </div>
              <div className="flex flex-col gap-2">
                <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 cursor-pointer text-sm font-medium"
                  data-testid="biz-logo-label">
                  <Upload className="h-4 w-4" /> Choose image
                  <input type="file" accept="image/*" className="hidden" onChange={onFile}
                    data-testid="biz-logo-input" />
                </label>
                {logoPreview && (
                  <Button type="button" variant="outline" size="sm" onClick={clearLogo}
                    className="text-rose-600 hover:bg-rose-50 hover:text-rose-700 w-fit"
                    data-testid="biz-logo-clear">
                    <X className="h-3.5 w-3.5 mr-1" /> Remove
                  </Button>
                )}
              </div>
            </div>
            <div className="text-xs text-slate-500">PNG / JPG up to 1MB. Used on bills & headers.</div>
          </div>

          <div className="sm:col-span-2 flex justify-end pt-2">
            <Button type="submit" disabled={saving}
              className="bg-sky-600 hover:bg-sky-700 text-white h-11 px-6 font-semibold"
              data-testid="biz-save-start-button">
              {saving ? "Saving…" : "Save & Start →"}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
