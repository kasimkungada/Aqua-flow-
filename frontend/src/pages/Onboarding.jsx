import { useState } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import { Droplets, Upload, ImageIcon, X, ArrowRight, Check } from "lucide-react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Card } from "../components/ui/card";
import { useBusiness } from "../context/BusinessContext";
import { useAuth } from "../context/AuthContext";
import { useLang } from "../i18n/LanguageContext";
import { formatApiError } from "../lib/api";
import { toast } from "sonner";

const MAX_LOGO_BYTES = 1_000_000; // ~1MB

export default function Onboarding() {
  const { user, ready } = useAuth();
  const { business, bizReady, save } = useBusiness();
  const { lang, setLanguage, languages, t } = useLang();
  const nav = useNavigate();
  const [step, setStep] = useState(1); // 1 = language, 2 = business form
  const [form, setForm] = useState({
    business_name: "",
    owner_name: "",
    phone: "",
    city: "",
    default_price_per_jar: 40,
    upi_id: "",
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
        language: lang,
      });
      toast.success(t("common.save"));
      nav("/");
    } catch (err) {
      toast.error(formatApiError(err));
    } finally {
      setSaving(false);
    }
  };

  // ---- Step 1: Language picker ----
  if (step === 1) {
    return (
      <div className="min-h-screen water-gradient flex items-center justify-center p-4 sm:p-8">
        <Card className="w-full max-w-2xl bg-white border-slate-200 rounded-2xl shadow-lg p-6 sm:p-10"
          data-testid="onboarding-language-step">
          <div className="flex items-center gap-3 mb-2">
            <div className="h-11 w-11 rounded-2xl bg-sky-600 text-white flex items-center justify-center shadow-sm">
              <Droplets className="h-6 w-6" />
            </div>
            <div>
              <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold">
                {t("common.appName")} · Step 1 / 2
              </div>
              <div className="font-heading text-xl font-bold text-slate-900">
                {t("onboarding.chooseLang")}
              </div>
            </div>
          </div>
          <p className="text-slate-600 mt-2">{t("onboarding.langSubtitle")}</p>

          <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-3" data-testid="language-grid">
            {languages.map((l) => {
              const active = l.code === lang;
              return (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => setLanguage(l.code)}
                  data-testid={`lang-option-${l.code}`}
                  className={`group h-24 rounded-xl border-2 px-3 text-left transition-all ${
                    active
                      ? "bg-sky-50 border-sky-500 ring-2 ring-sky-200"
                      : "bg-white border-slate-200 hover:border-sky-300"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-3xl leading-none">{l.flag}</span>
                    {active && <Check className="h-4 w-4 text-sky-600" />}
                  </div>
                  <div className="mt-2 font-heading font-semibold text-slate-900 text-sm">{l.name}</div>
                  <div className="text-xs text-slate-500 truncate">{l.native}</div>
                </button>
              );
            })}
          </div>

          <div className="mt-8 flex justify-end">
            <Button
              type="button"
              onClick={() => setStep(2)}
              className="bg-sky-600 hover:bg-sky-700 h-11 px-6 font-semibold"
              data-testid="onboarding-continue-button"
            >
              {t("onboarding.continue")} <ArrowRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // ---- Step 2: Business form ----
  return (
    <div className="min-h-screen water-gradient flex items-center justify-center p-4 sm:p-8">
      <Card className="w-full max-w-2xl bg-white border-slate-200 rounded-2xl shadow-lg p-6 sm:p-10"
        data-testid="onboarding-page">
        <div className="flex items-center gap-3 mb-2">
          <div className="h-11 w-11 rounded-2xl bg-sky-600 text-white flex items-center justify-center shadow-sm">
            <Droplets className="h-6 w-6" />
          </div>
          <div>
            <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold">
              {t("onboarding.welcome")} · Step 2 / 2
            </div>
            <div className="font-heading text-xl font-bold text-slate-900">{t("onboarding.setupTitle")}</div>
          </div>
        </div>
        <p className="text-slate-600 mt-2">{t("onboarding.subtitle")}</p>

        <form onSubmit={submit} className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-5" data-testid="onboarding-form">
          <div className="space-y-2 sm:col-span-2">
            <Label>{t("signup.businessName")}</Label>
            <Input required value={form.business_name}
              onChange={(e) => setForm({ ...form, business_name: e.target.value })}
              data-testid="biz-name-input" className="h-11" />
          </div>
          <div className="space-y-2">
            <Label>{t("signup.ownerName")}</Label>
            <Input required value={form.owner_name}
              onChange={(e) => setForm({ ...form, owner_name: e.target.value })}
              data-testid="biz-owner-input" className="h-11" />
          </div>
          <div className="space-y-2">
            <Label>{t("signup.phone")}</Label>
            <Input required value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              data-testid="biz-phone-input" className="h-11" />
          </div>
          <div className="space-y-2">
            <Label>{t("signup.city")}</Label>
            <Input required value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              data-testid="biz-city-input" className="h-11" />
          </div>
          <div className="space-y-2">
            <Label>{t("onboarding.defaultPrice")}</Label>
            <Input type="number" min="1" step="0.5" required value={form.default_price_per_jar}
              onChange={(e) => setForm({ ...form, default_price_per_jar: e.target.value })}
              data-testid="biz-price-input" className="h-11" />
          </div>

          <div className="sm:col-span-2 space-y-2">
            <Label>{t("signup.upiOptional")}</Label>
            <Input value={form.upi_id} onChange={(e) => setForm({ ...form, upi_id: e.target.value })}
              placeholder="yourname@okaxis"
              data-testid="biz-upi-input" className="h-11" />
          </div>

          <div className="sm:col-span-2 space-y-2">
            <Label>{t("onboarding.logo")}</Label>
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
          </div>

          <div className="sm:col-span-2 flex justify-between pt-2">
            <Button type="button" variant="outline" onClick={() => setStep(1)} data-testid="onboarding-back-button">
              ← {t("settings.appLanguage")}
            </Button>
            <Button type="submit" disabled={saving}
              className="bg-sky-600 hover:bg-sky-700 text-white h-11 px-6 font-semibold"
              data-testid="biz-save-start-button">
              {saving ? t("common.saving") : t("onboarding.saveStart")} <ArrowRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
