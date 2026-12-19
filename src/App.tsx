import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { supabase } from "./services/supabase";
import Sidebar from "./components/Sidebar";
import ProtectedRoute from "./components/ProtectedRoute";
import Dashboard from "./pages/Dashboard";
import Customers from "./pages/Customers";
import Invoices from "./pages/Invoices";
import Expenses from "./pages/Expenses";
import Leads from "./pages/Leads";
import Tasks from "./pages/Tasks";
import Reports from "./pages/Reports";
import Settings from "./pages/Settings";
import Login from "./pages/Login";
import Logout from "./pages/Logout";
import Register from "./pages/Register";
import ResetPassword from "./pages/ResetPassword";

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const location = useLocation();

  useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(({ data, error }) => {
      if (!active) return;
      if (error) console.error("Authentication check failed", error);
      setUser(data.user ?? null);
      setLoading(false);
    }).catch((error) => {
      if (active) {
        console.error("Authentication check failed", error);
        setLoading(false);
      }
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) {
        setUser(session?.user ?? null);
        setLoading(false);
      }
    });
    return () => { active = false; subscription.unsubscribe(); };
  }, []);

  // Preserve the existing password-recovery redirect behavior.
  useEffect(() => {
    if (window.location.hash.includes("access_token") && location.pathname !== "/reset-password") {
      window.location.replace("/reset-password" + window.location.hash);
    }
  }, [location.pathname]);

  if (loading) {
    return <div role="status" className="flex min-h-screen items-center justify-center bg-slate-950 px-4 text-white">
      Loading BizPilot...
    </div>;
  }

  const authPage = ["/login", "/register", "/reset-password", "/logout"].includes(location.pathname);
  const showSidebar = Boolean(user) && !authPage;

  return (
    <div className="flex min-h-screen min-w-0 flex-col bg-slate-950 text-white md:flex-row">
      {showSidebar && <Sidebar />}
      {/* min-w-0 prevents flex content from pushing the sidebar or viewport wider. */}
      <main id="main-content" className="min-w-0 w-full flex-1 overflow-x-hidden md:w-0">
        <Routes>
          <Route path="/" element={<Navigate to={user ? "/dashboard" : "/login"} replace />} />
          <Route path="/login" element={<Login />} />
          <Route path="/logout" element={<Logout />} />
          <Route path="/register" element={<Register />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/customers" element={<ProtectedRoute><Customers /></ProtectedRoute>} />
          <Route path="/invoices" element={<ProtectedRoute><Invoices /></ProtectedRoute>} />
          <Route path="/expenses" element={<ProtectedRoute><Expenses /></ProtectedRoute>} />
          <Route path="/leads" element={<ProtectedRoute><Leads /></ProtectedRoute>} />
          <Route path="/tasks" element={<ProtectedRoute><Tasks /></ProtectedRoute>} />
          <Route path="/reports" element={<ProtectedRoute><Reports /></ProtectedRoute>} />
          <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
          <Route path="*" element={<Navigate to={user ? "/dashboard" : "/login"} replace />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
