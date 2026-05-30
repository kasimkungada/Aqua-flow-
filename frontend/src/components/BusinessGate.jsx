import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useBusiness } from "../context/BusinessContext";

// Redirects to /onboarding if user has no business profile yet.
// Super admins bypass this gate entirely.
export default function BusinessGate({ children }) {
  const { user } = useAuth();
  const { business, bizReady } = useBusiness();
  const location = useLocation();

  // Super admins should be redirected to their own console.
  if (user && user.role === "super_admin") {
    if (location.pathname !== "/super") return <Navigate to="/super" replace />;
    return children;
  }

  if (!bizReady) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-slate-500" data-testid="loading-business">Loading…</div>
      </div>
    );
  }
  if (!business && location.pathname !== "/onboarding") {
    return <Navigate to="/onboarding" replace />;
  }
  return children;
}
