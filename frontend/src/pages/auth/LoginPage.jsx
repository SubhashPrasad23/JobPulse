import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { GoogleIcon } from "../../components/GoogleIcon";
import { useAuth } from "../../context/useAuth";
import { googleLoginUrl } from "../../lib/api";

export function LoginPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isRedirecting, setIsRedirecting] = useState(false);
  const errorParam = new URLSearchParams(location.search).get("error");
  const hasError = Boolean(errorParam);

  const errorMessages = {
    google_auth_failed: "Google sign-in failed. Please try again.",
    oauth_not_configured: "Google OAuth is not configured on the server.",
    default: "Sign-in was not completed. Please try again.",
  };
  const errorMessage = errorMessages[errorParam] || errorMessages.default;

  useEffect(() => {
    if (!loading && user) {
      navigate("/dashboard", { replace: true });
    }
  }, [loading, navigate, user]);

  function handleGoogleLogin() {
    setIsRedirecting(true);
    window.location.assign(googleLoginUrl);
  }

  return (
    <main className="fixed inset-0 flex items-center justify-center bg-[#0f1117]">
      <div className="w-full max-w-[360px] mx-4 text-center border p-5 border-[#374151] shadow-md rounded-lg">
        <h1 className="text-[28px] font-bold text-white mb-2">JobPulse</h1>
        <p className="text-[14px] text-[#6b7280] mb-8">Job intelligence powered by your Gmail</p>

        {hasError && (
          <div role="alert" className="mb-4 rounded-lg bg-red-950/50 border border-red-900/50 px-4 py-3 text-[12px] text-red-400">
            {errorMessage}
          </div>
        )}

        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={isRedirecting}
          className="flex h-12 w-full items-center justify-center gap-3 rounded-lg border border-[#374151] bg-[#111827] text-[14px] font-medium text-white shadow-sm transition hover:bg-[#1f2937] hover:border-[#4b5563] disabled:cursor-wait disabled:opacity-60"
        >
          {isRedirecting ? (
            <span className="size-5 animate-spin rounded-full border-2 border-[#374151] border-t-blue-500" />
          ) : (
            <GoogleIcon />
          )}
          {isRedirecting ? "Signing in..." : "Sign in with Google"}
        </button>
      </div>
    </main>
  );
}
