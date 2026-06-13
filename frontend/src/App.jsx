import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './hooks/useAuth';

// Pages
import LoginPage       from './pages/Login';
import DashboardPage   from './pages/Dashboard';
import HRPage          from './pages/HR';
import InventoryPage   from './pages/Inventory';
import ProcurementPage from './pages/Procurement';
import SalesPage       from './pages/Sales';
import AccountingPage  from './pages/Accounting';
import ReportsPage     from './pages/Reports';

// Layout
import { Sidebar } from "./components/Sidebar";
import { Topbar }  from "./components/Topbar";

/**
 * Wraps protected routes — redirects to /login if not authenticated.
 */
function PrivateLayout({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-screen">Loading…</div>;
  if (!user)   return <Navigate to="/login" replace />;
  return (
    <div className="erp-wrap">
      <Sidebar />
      <div className="main">
        <Topbar />
        <div className="content">{children}</div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public */}
        <Route path="/login" element={<LoginPage />} />

        {/* Protected */}
        <Route path="/" element={
          <PrivateLayout><DashboardPage /></PrivateLayout>
        } />
        <Route path="/hr" element={
          <PrivateLayout><HRPage /></PrivateLayout>
        } />
        <Route path="/inventory" element={
          <PrivateLayout><InventoryPage /></PrivateLayout>
        } />
        <Route path="/procurement" element={
          <PrivateLayout><ProcurementPage /></PrivateLayout>
        } />
        <Route path="/sales" element={
          <PrivateLayout><SalesPage /></PrivateLayout>
        } />
        <Route path="/accounting" element={
          <PrivateLayout><AccountingPage /></PrivateLayout>
        } />
        <Route path="/reports" element={
          <PrivateLayout><ReportsPage /></PrivateLayout>
        } />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
