import { Navigate, useLocation } from "react-router-dom";
import { useBusiness } from "../context/BusinessContext";

// Redirects to /onboarding if user has no business profile yet.
// Skips redirect for /onboarding itself.
export default function BusinessGate({ children }) {
  const { business, bizReady } = useBusiness();
  const location = useLocation();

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
