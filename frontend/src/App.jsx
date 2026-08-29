import { Navigate, Route, Routes } from "react-router-dom";
import { AuthCallbackPage } from "./pages/auth/AuthCallbackPage";
import { DashboardPage } from "./pages/dashboard/DashboardPage";
import { EmailJobsPage } from "./pages/emails/EmailJobsPage";
import { LoginPage } from "./pages/auth/LoginPage";
import { useAuth } from "./context/useAuth";
import { LoadingScreen } from "./components/LoadingScreen";

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <LoadingScreen label="Checking your account" />;
  return <Navigate to={user ? "/dashboard" : "/login"} replace />;
}

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingScreen label="Checking your account" />;
  return user ? children : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/auth/callback" element={<AuthCallbackPage />} />
      <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
      <Route path="/emails/:emailId" element={<ProtectedRoute><EmailJobsPage /></ProtectedRoute>} />
      <Route path="*" element={<HomeRedirect />} />
    </Routes>
  );
}
