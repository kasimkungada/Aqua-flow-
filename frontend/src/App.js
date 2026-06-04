import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { BusinessProvider } from "@/context/BusinessContext";
import { LanguageProvider } from "@/i18n/LanguageContext";
import LanguageBridge from "@/i18n/LanguageBridge";
import ProtectedRoute from "@/components/ProtectedRoute";
import BusinessGate from "@/components/BusinessGate";
import Layout from "@/components/Layout";

import Login from "@/pages/Login";
import Signup from "@/pages/Signup";
import Onboarding from "@/pages/Onboarding";
import SimpleHome from "@/pages/SimpleHome";
import SuperPanel from "@/pages/SuperPanel";
import Dashboard from "@/pages/Dashboard";
import Customers from "@/pages/Customers";
import CustomerDetail from "@/pages/CustomerDetail";
import Orders from "@/pages/Orders";
import Deliveries from "@/pages/Deliveries";
import DeliveryBoys from "@/pages/DeliveryBoys";
import Payments from "@/pages/Payments";
import Inventory from "@/pages/Inventory";
import Reports from "@/pages/Reports";
import BusinessSettings from "@/pages/BusinessSettings";
import BulkWhatsApp from "@/pages/BulkWhatsApp";

// Protected route for tenant business owners (not super admins).
const Protected = ({ children }) => (
  <ProtectedRoute>
    <BusinessGate>
      <Layout>{children}</Layout>
    </BusinessGate>
  </ProtectedRoute>
);

// Simple Home — same protection but NO sidebar layout (full-screen owner mode).
const SimpleProtected = ({ children }) => (
  <ProtectedRoute>
    <BusinessGate>{children}</BusinessGate>
  </ProtectedRoute>
);

const OnboardingRoute = () => (
  <ProtectedRoute>
    <Onboarding />
  </ProtectedRoute>
);

// Route guard for super admins only.
function SuperRoute({ children }) {
  const { user, ready } = useAuth();
  if (!ready) {
    return <div className="min-h-screen flex items-center justify-center text-slate-500">Loading…</div>;
  }
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== "super_admin") return <Navigate to="/" replace />;
  return children;
}

// Auto-redirect "/" based on role: super admin → /super, owner → SimpleHome
function HomeRouter() {
  const { user, ready } = useAuth();
  if (!ready) {
    return <div className="min-h-screen flex items-center justify-center text-slate-500">Loading…</div>;
  }
  if (user && user.role === "super_admin") return <Navigate to="/super" replace />;
  return <SimpleProtected><SimpleHome /></SimpleProtected>;
}

function App() {
  return (
    <div className="App">
      <AuthProvider>
        <BusinessProvider>
          <LanguageProvider>
            <LanguageBridge />
            <BrowserRouter>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
              <Route path="/onboarding" element={<OnboardingRoute />} />
              <Route path="/super" element={<SuperRoute><SuperPanel /></SuperRoute>} />
              <Route path="/" element={<HomeRouter />} />
              <Route path="/dashboard" element={<Protected><Dashboard /></Protected>} />
              <Route path="/customers" element={<Protected><Customers /></Protected>} />
              <Route path="/customers/:id" element={<Protected><CustomerDetail /></Protected>} />
              <Route path="/orders" element={<Protected><Orders /></Protected>} />
              <Route path="/deliveries" element={<Protected><Deliveries /></Protected>} />
              <Route path="/delivery-boys" element={<Protected><DeliveryBoys /></Protected>} />
              <Route path="/payments" element={<Protected><Payments /></Protected>} />
              <Route path="/inventory" element={<Protected><Inventory /></Protected>} />
              <Route path="/reports" element={<Protected><Reports /></Protected>} />
              <Route path="/settings" element={<Protected><BusinessSettings /></Protected>} />
              <Route path="/bulk-whatsapp" element={<Protected><BulkWhatsApp /></Protected>} />
            </Routes>
            <Toaster richColors position="top-right" />
          </BrowserRouter>
          </LanguageProvider>
        </BusinessProvider>
      </AuthProvider>
    </div>
  );
}

export default App;
