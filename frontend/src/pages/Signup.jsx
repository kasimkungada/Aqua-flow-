import { useState } from "react";
import { useNavigate, Link, Navigate } from "react-router-dom";
import { Droplets, Eye, EyeOff, ArrowRight } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { api, formatApiError } from "../lib/api";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";

export default function Signup() {
  const { user, ready } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({
    business_name: "",
    owner_name: "",
    phone: "",
    city: "",
    email: "",
    password: "",
    default_price_per_jar: 40,
    upi_id: "",
  });
  const [show, setShow] = useState(false);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  if (ready && user) return <Navigate to="/" replace />;

  const onChange = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    setLoading(true);
    try {
      const payload = { ...form, default_price_per_jar: Number(form.default_price_per_jar) || 40 };
      const { data } = await api.post("/auth/signup", payload);
      localStorage.setItem("aquaflow_token", data.access_token);
      // Reload to re-init auth context
      window.location.href = "/";
    } catch (e) {
      setErr(formatApiError(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-white" data-testid="signup-page">
      {/* Left: brand panel */}
      <div className="hidden lg:flex relative items-center bg-sky-700 text-white">
        <img
          src="https://images.unsplash.com/photo-1606192158748-22d0e32054a4?crop=entropy&cs=srgb&fm=jpg&q=85&w=1600"
          alt="Water jars"
          className="absolute inset-0 h-full w-full object-cover opacity-30"
        />
        <div className="relative p-12 z-10">
          <div className="inline-flex items-center gap-2 bg-white/15 backdrop-blur rounded-full px-3 py-1 text-xs font-medium border border-white/20 mb-8">
            <Droplets className="h-3.5 w-3.5" /> AquaFlow — SaaS for Water Suppliers
          </div>
          <h2 className="text-4xl font-heading font-bold leading-tight">
            Start free.<br />Grow your jar-delivery business.
          </h2>
          <ul className="mt-6 space-y-2 text-white/90 text-sm">
            <li>✓ Customer khata & monthly bills</li>
            <li>✓ Auto-assign delivery staff by area</li>
            <li>✓ UPI payment links + WhatsApp reminders</li>
            <li>✓ 50 customers free, upgrade anytime</li>
          </ul>
        </div>
      </div>

      {/* Right: form */}
      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <div className="flex items-center gap-3 mb-8">
            <div className="h-11 w-11 rounded-2xl bg-sky-600 text-white flex items-center justify-center shadow-md">
              <Droplets className="h-6 w-6" />
            </div>
            <div>
              <div className="font-heading font-bold text-xl text-slate-900">AquaFlow</div>
              <div className="text-xs uppercase tracking-wider text-slate-500">Naya account banao</div>
            </div>
          </div>

          <h1 className="text-2xl sm:text-3xl font-heading font-bold text-slate-900 tracking-tight">
            Apna business register karo
          </h1>
          <p className="text-slate-600 mt-1 text-sm">
            Free plan — 50 customers tak. Sirf 1 minute mein setup.
          </p>

          <form onSubmit={submit} className="mt-6 space-y-4" data-testid="signup-form">
            <div className="space-y-1.5">
              <Label htmlFor="business_name">Business Name / दुकान का नाम *</Label>
              <Input
                id="business_name"
                value={form.business_name}
                onChange={onChange("business_name")}
                placeholder="e.g. Shri Ram Jal Seva"
                required
                data-testid="signup-business-name"
                className="h-11"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="owner_name">Aapka Naam *</Label>
                <Input
                  id="owner_name"
                  value={form.owner_name}
                  onChange={onChange("owner_name")}
                  required
                  data-testid="signup-owner-name"
                  className="h-11"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="phone">Phone *</Label>
                <Input
                  id="phone"
                  value={form.phone}
                  onChange={onChange("phone")}
                  required
                  placeholder="98XXXXXXXX"
                  data-testid="signup-phone"
                  className="h-11"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="city">City / शहर *</Label>
                <Input
                  id="city"
                  value={form.city}
                  onChange={onChange("city")}
                  required
                  data-testid="signup-city"
                  className="h-11"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="price">Jar Price (₹) *</Label>
                <Input
                  id="price"
                  type="number"
                  min="1"
                  value={form.default_price_per_jar}
                  onChange={onChange("default_price_per_jar")}
                  required
                  data-testid="signup-price"
                  className="h-11"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="upi_id">UPI ID (optional)</Label>
              <Input
                id="upi_id"
                value={form.upi_id}
                onChange={onChange("upi_id")}
                placeholder="yourname@upi"
                data-testid="signup-upi"
                className="h-11"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="email">Email *</Label>
              <Input
                id="email"
                type="email"
                value={form.email}
                onChange={onChange("email")}
                required
                data-testid="signup-email"
                className="h-11"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Password * (min 6)</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={show ? "text" : "password"}
                  value={form.password}
                  onChange={onChange("password")}
                  required
                  minLength={6}
                  data-testid="signup-password"
                  className="h-11 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShow((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {err && (
              <div
                className="bg-rose-50 border border-rose-200 text-rose-700 text-sm px-3 py-2 rounded-md"
                data-testid="signup-error"
              >
                {err}
              </div>
            )}

            <Button
              type="submit"
              disabled={loading}
              className="w-full h-11 bg-sky-600 hover:bg-sky-700 text-white font-semibold"
              data-testid="signup-submit-button"
            >
              {loading ? "Creating account…" : (
                <>Create Free Account <ArrowRight className="h-4 w-4 ml-1" /></>
              )}
            </Button>
          </form>

          <div className="mt-6 text-sm text-slate-600 text-center">
            Already have an account?{" "}
            <Link to="/login" className="text-sky-700 font-semibold hover:underline" data-testid="goto-login-link">
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
