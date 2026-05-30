import { useState } from "react";
import { useNavigate, Navigate, Link } from "react-router-dom";
import { Droplets, Eye, EyeOff } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { formatApiError } from "../lib/api";

const LOGIN_BG =
  "https://images.unsplash.com/photo-1606192158748-22d0e32054a4?crop=entropy&cs=srgb&fm=jpg&q=85&w=1600";

export default function Login() {
  const { user, ready, login } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState("admin@aquaflow.in");
  const [password, setPassword] = useState("admin123");
  const [show, setShow] = useState(false);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  if (ready && user) return <Navigate to="/" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    setLoading(true);
    try {
      await login(email, password);
      nav("/");
    } catch (e) {
      setErr(formatApiError(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Left: form */}
      <div className="flex items-center justify-center p-6 sm:p-10 bg-white">
        <div className="w-full max-w-md">
          <div className="flex items-center gap-3 mb-10">
            <div className="h-11 w-11 rounded-2xl bg-sky-600 text-white flex items-center justify-center shadow-md">
              <Droplets className="h-6 w-6" />
            </div>
            <div>
              <div className="font-heading font-bold text-xl text-slate-900">AquaFlow</div>
              <div className="text-xs uppercase tracking-wider text-slate-500">Admin Panel</div>
            </div>
          </div>
          <h1 className="text-3xl sm:text-4xl font-heading font-bold text-slate-900 tracking-tight">
            Welcome back
          </h1>
          <p className="text-slate-600 mt-2">
            Sign in to manage deliveries, customers & payments.
            <span className="block text-sm text-slate-500 mt-1">डिलीवरी प्रबंधन के लिए लॉग इन करें</span>
          </p>

          <form onSubmit={submit} className="mt-8 space-y-5" data-testid="login-form">
            <div className="space-y-2">
              <Label htmlFor="email">Email / ईमेल</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@aquaflow.in"
                required
                data-testid="login-email-input"
                className="h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password / पासवर्ड</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={show ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  data-testid="login-password-input"
                  className="h-11 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShow((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  data-testid="toggle-password-visibility"
                  aria-label="Toggle password visibility"
                >
                  {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {err && (
              <div
                className="bg-rose-50 border border-rose-200 text-rose-700 text-sm px-3 py-2 rounded-md"
                data-testid="login-error"
              >
                {err}
              </div>
            )}

            <Button
              type="submit"
              disabled={loading}
              className="w-full h-11 bg-sky-600 hover:bg-sky-700 text-white font-semibold"
              data-testid="login-submit-button"
            >
              {loading ? "Signing in…" : "Sign In"}
            </Button>
          </form>

          <div className="mt-6 text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1">
            <div className="font-semibold text-slate-700">Demo credentials</div>
            <div>Owner: <code>admin@aquaflow.in</code> / <code>admin123</code></div>
            <div>Super Admin: <code>super@aquaflow.in</code> / <code>super123</code></div>
          </div>

          <div className="mt-6 text-sm text-slate-600 text-center">
            Naye ho?{" "}
            <Link to="/signup" className="text-sky-700 font-semibold hover:underline" data-testid="goto-signup-link">
              Apna business register karo
            </Link>
          </div>
        </div>
      </div>

      {/* Right: brand panel */}
      <div className="hidden lg:block relative">
        <img
          src={LOGIN_BG}
          alt="Water jars being delivered"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-tr from-sky-900/80 via-sky-700/50 to-sky-500/30" />
        <div className="absolute inset-0 flex flex-col justify-end p-12 text-white">
          <div className="max-w-md">
            <div className="inline-flex items-center gap-2 bg-white/15 backdrop-blur rounded-full px-3 py-1 text-xs font-medium mb-6 border border-white/20">
              <Droplets className="h-3.5 w-3.5" /> Shuddh Jal, Har Ghar (शुद्ध जल, हर घर)
            </div>
            <h2 className="text-4xl font-heading font-bold leading-tight">
              Run your water delivery business like a pro.
            </h2>
            <p className="mt-4 text-white/90 leading-relaxed">
              Orders, customers, khata, inventory — all in one simple dashboard built for Indian water suppliers.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
