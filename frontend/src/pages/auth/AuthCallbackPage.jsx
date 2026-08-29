import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { LoadingScreen } from "../../components/LoadingScreen";
import { useAuth } from "../../context/useAuth";

export function AuthCallbackPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, loading } = useAuth();
  const [error, setError] = useState(null);

  useEffect(() => {
    const urlError = searchParams.get("error");
    if (urlError) {
      navigate(`/login?error=${urlError}`, { replace: true });
      return;
    }

    if (loading) return undefined;

    if (user) {
      navigate("/dashboard", { replace: true });
      return undefined;
    }

    setError("Authentication failed. Please try again.");
    const timeoutId = window.setTimeout(() => {
      navigate("/login?error=google_auth_failed", { replace: true });
    }, 2000);

    return () => window.clearTimeout(timeoutId);
  }, [loading, navigate, searchParams, user]);

  if (error) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-[#111c35]">
        <div className="rounded-2xl bg-white p-8 text-center shadow-xl">
          <p className="text-red-600 font-medium">{error}</p>
          <p className="mt-2 text-sm text-gray-500">Redirecting to login...</p>
        </div>
      </div>
    );
  }

  return (
    <LoadingScreen label="Finishing your secure sign-in" />
  );
}
