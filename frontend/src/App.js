import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/context/AuthContext";
import { BusinessProvider } from "@/context/BusinessContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import BusinessGate from "@/components/BusinessGate";
import Layout from "@/components/Layout";

import Login from "@/pages/Login";
import Onboarding from "@/pages/Onboarding";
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

const Protected = ({ children }) => (
  <ProtectedRoute>
    <BusinessGate>
      <Layout>{children}</Layout>
    </BusinessGate>
  </ProtectedRoute>
);

const OnboardingRoute = () => (
  <ProtectedRoute>
    <Onboarding />
  </ProtectedRoute>
);

function App() {
  return (
    <div className="App">
      <AuthProvider>
        <BusinessProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/onboarding" element={<OnboardingRoute />} />
              <Route path="/" element={<Protected><Dashboard /></Protected>} />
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
        </BusinessProvider>
      </AuthProvider>
    </div>
  );
}

export default App;
