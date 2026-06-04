import { useEffect, useState } from "react";
import { Upload, ImageIcon, X, Save, Settings as SettingsIcon, Globe, Check } from "lucide-react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Card } from "../components/ui/card";
import { useBusiness } from "../context/BusinessContext";
import { useLang } from "../i18n/LanguageContext";
import { formatApiError } from "../lib/api";
import { toast } from "sonner";

const MAX_LOGO_BYTES = 1_000_000;

export default function BusinessSettings() {
  const { business, save } = useBusiness();
  const { lang, setLanguage, languages, t } = useLang();
  const [form, setForm] = useState({
    business_name: "",
    owner_name: "",
    phone: "",
    city: "",
    default_price_per_jar: 40,
    upi_id: "",
    logo_data_url: "",
    language: "en",
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (business) {
      setForm({
        business_name: business.business_name || "",
        owner_name: business.owner_name || "",
        phone: business.phone || "",
        city: business.city || "",
        default_price_per_jar: business.default_price_per_jar ?? 40,
        upi_id: business.upi_id || "",
        logo_data_url: business.logo_data_url || "",
        language: business.language || lang || "en",
      });
    }
  }, [business, lang]);

  const onFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_LOGO_BYTES) {
      toast.error("Logo too large (max 1 MB)");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setForm((f) => ({ ...f, logo_data_url: String(reader.result || "") }));
    reader.readAsDataURL(file);
  };

  const clearLogo = () => setForm((f) => ({ ...f, logo_data_url: "" }));

  const onLanguagePick = async (code) => {
    setForm((f) => ({ ...f, language: code }));
    setLanguage(code); // immediate UI switch
    // Persist immediately so other devices / reloads pick it up.
    try {
      await save({
        business_name: form.business_name || (business?.business_name ?? ""),
        owner_name: form.owner_name || (business?.owner_name ?? ""),
        phone: form.phone || (business?.phone ?? ""),
        city: form.city || (business?.city ?? ""),
        default_price_per_jar: Number(form.default_price_per_jar) || 40,
        upi_id: form.upi_id || "",
        logo_data_url: form.logo_data_url || "",
        language: code,
      });
    } catch (err) {
      toast.error(formatApiError(err));
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await save({
        ...form,
        default_price_per_jar: Number(form.default_price_per_jar) || 40,
      });
      toast.success(t("common.saveChanges"));
    } catch (err) {
      toast.error(formatApiError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl" data-testid="business-settings-page">
      <div>
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-700 bg-sky-50 border border-sky-100 rounded-full px-2.5 py-1">
          <SettingsIcon className="h-3.5 w-3.5" /> {t("nav.settings")}
        </div>
        <h1 className="mt-3 text-3xl font-heading font-bold text-slate-900 tracking-tight">
          {t("settings.title")}
        </h1>
        <p className="text-slate-600 mt-1">{t("settings.subtitle")}</p>
      </div>

      {/* Language selector card */}
      <Card className="p-6 bg-white border-slate-200 rounded-xl" data-testid="settings-language-card">
        <div className="flex items-start gap-3 mb-4">
          <div className="h-10 w-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
            <Globe className="h-5 w-5" />
          </div>
          <div>
            <div className="font-heading font-semibold text-slate-900 text-lg">{t("settings.appLanguage")}</div>
            <div className="text-sm text-slate-500">{t("settings.langHelp")}</div>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {languages.map((l) => {
            const active = l.code === form.language;
            return (
              <button
                key={l.code}
                type="button"
                onClick={() => onLanguagePick(l.code)}
                data-testid={`lang-pick-${l.code}`}
                className={`group h-20 rounded-xl border-2 px-3 text-left transition-all ${
                  active
                    ? "bg-sky-50 border-sky-500 ring-2 ring-sky-200"
                    : "bg-white border-slate-200 hover:border-sky-300"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-2xl leading-none">{l.flag}</span>
                  {active && <Check className="h-4 w-4 text-sky-600" />}
                </div>
                <div className="mt-1 font-heading font-semibold text-slate-900 text-sm">{l.name}</div>
                <div className="text-[11px] text-slate-500 truncate">{l.native}</div>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Business info card */}
      <Card className="p-6 bg-white border-slate-200 rounded-xl">
        <form onSubmit={submit} className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="space-y-2 sm:col-span-2">
            <Label>{t("signup.businessName")}</Label>
            <Input required value={form.business_name}
              onChange={(e) => setForm({ ...form, business_name: e.target.value })}
              data-testid="settings-name-input" className="h-11" />
          </div>
          <div className="space-y-2">
            <Label>{t("signup.ownerName")}</Label>
            <Input required value={form.owner_name}
              onChange={(e) => setForm({ ...form, owner_name: e.target.value })}
              data-testid="settings-owner-input" className="h-11" />
          </div>
          <div className="space-y-2">
            <Label>{t("signup.phone")}</Label>
            <Input required value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              data-testid="settings-phone-input" className="h-11" />
          </div>
          <div className="space-y-2">
            <Label>{t("signup.city")}</Label>
            <Input required value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              data-testid="settings-city-input" className="h-11" />
          </div>
          <div className="space-y-2">
            <Label>{t("onboarding.defaultPrice")}</Label>
            <Input type="number" min="1" step="0.5" required value={form.default_price_per_jar}
              onChange={(e) => setForm({ ...form, default_price_per_jar: e.target.value })}
              data-testid="settings-price-input" className="h-11" />
          </div>
          <div className="sm:col-span-2 space-y-2">
            <Label>{t("signup.upiOptional")}</Label>
            <Input value={form.upi_id} onChange={(e) => setForm({ ...form, upi_id: e.target.value })}
              placeholder="yourname@okaxis"
              data-testid="settings-upi-input" className="h-11" />
          </div>
          <div className="sm:col-span-2 space-y-2">
            <Label>{t("onboarding.logo")}</Label>
            <div className="flex items-center gap-4">
              <div className="h-20 w-20 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center overflow-hidden">
                {form.logo_data_url ? (
                  <img src={form.logo_data_url} alt="logo" className="h-full w-full object-cover" />
                ) : (
                  <ImageIcon className="h-6 w-6 text-slate-400" />
                )}
              </div>
              <div className="flex flex-col gap-2">
                <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 cursor-pointer text-sm font-medium">
                  <Upload className="h-4 w-4" /> Change logo
                  <input type="file" accept="image/*" className="hidden" onChange={onFile}
                    data-testid="settings-logo-input" />
                </label>
                {form.logo_data_url && (
                  <Button type="button" variant="outline" size="sm" onClick={clearLogo}
                    className="text-rose-600 hover:bg-rose-50 hover:text-rose-700 w-fit"
                    data-testid="settings-logo-clear">
                    <X className="h-3.5 w-3.5 mr-1" /> Remove
                  </Button>
                )}
              </div>
            </div>
          </div>

          <div className="sm:col-span-2 flex justify-end">
            <Button type="submit" disabled={saving} className="bg-sky-600 hover:bg-sky-700 h-11 px-5"
              data-testid="settings-save-button">
              <Save className="h-4 w-4 mr-1" /> {saving ? t("common.saving") : t("common.saveChanges")}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
