import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LoadingScreen } from "../../components/LoadingScreen";
import { useAuth } from "../../context/useAuth";
import { fetchJobEmails } from "../../lib/api";
import { formatReceivedAt } from "../../lib/formatters";

export function DashboardPage() {
  const { user, logout: doLogout } = useAuth();
  const navigate = useNavigate();
  const loadedOnce = useRef(false);
  const [refreshNumber, setRefreshNumber] = useState(0);
  const [emails, setEmails] = useState([]);
  const [activeSource, setActiveSource] = useState("All");
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [nextPageToken, setNextPageToken] = useState(null);
  const [error, setError] = useState("");

  const sourceTabs = ["All", "LinkedIn", "Naukri", "Indeed"];

  const visibleEmails = activeSource === "All" ? emails : emails.filter((email) => email.source === activeSource);

  useEffect(() => {
    if (!user || (refreshNumber === 0 && loadedOnce.current)) return;
    loadedOnce.current = true;

    async function loadEmails() {
      try {
        const data = await fetchJobEmails(20);
        setEmails(data.emails || []);
        setNextPageToken(data.nextPageToken || null);
      } catch (requestError) {
        setError(requestError.message || "Could not load job emails.");
      } finally {
        setLoading(false);
      }
    }

    void loadEmails();
  }, [refreshNumber, user]);

  function refreshEmails() {
    setError("");
    setEmails([]);
    setNextPageToken(null);
    setLoading(true);
    setRefreshNumber((value) => value + 1);
  }

  async function loadMoreEmails() {
    if (!nextPageToken || loadingMore) return;

    setError("");
    setLoadingMore(true);
    try {
      const data = await fetchJobEmails(20, nextPageToken);
      setEmails((currentEmails) => [...currentEmails, ...(data.emails || [])]);
      setNextPageToken(data.nextPageToken || null);
    } catch (requestError) {
      setError(requestError.message || "Could not load more job emails.");
    } finally {
      setLoadingMore(false);
    }
  }

  async function handleLogout() {
    try {
      await doLogout();
    } finally {
      navigate("/login", { replace: true });
    }
  }

  if (loading) {
    return <LoadingScreen label="Finding job emails in Gmail" />;
  }

  return (
    <main className="min-h-screen bg-[#0f1117] px-6 py-6 text-white sm:px-8">
      <div className="mx-auto sm:max-w-4/5">
        <header className="mb-10 flex items-center justify-between gap-4">
          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-blue-400">JobPulse</p>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Job emails</h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={refreshEmails}
              disabled={loading}
              className="rounded-lg border border-white/10 px-3 py-2 text-sm text-gray-300 hover:bg-white/5 disabled:opacity-50"
            >
              Refresh
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg border border-white/10 px-3 py-2 text-sm text-gray-300 hover:bg-white/5"
            >
              Logout
            </button>
          </div>
        </header>

        {error && (
          <p role="alert" className="mb-6 rounded-lg bg-red-950/50 px-4 py-3 text-sm text-red-300">
            {error}
          </p>
        )}

        <nav className="mb-6 flex gap-2 overflow-x-auto border-b border-white/10" aria-label="Job email sources">
          {sourceTabs.map((source) => {
            const isActive = source === activeSource;
            const count = source === "All" ? emails.length : emails.filter((email) => email.source === source).length;
            return (
              <button
                key={source}
                type="button"
                onClick={() => setActiveSource(source)}
                className={`shrink-0 border-b-2 px-3 py-3 text-sm ${
                  isActive ? "border-blue-400 text-blue-300" : "border-transparent text-gray-500 hover:text-white"
                }`}
              >
                {source}
                <span className="ml-2 text-xs text-gray-600">{count}</span>
              </button>
            );
          })}
        </nav>

        {!error && visibleEmails.length === 0 && (
          <p className="rounded-xl border border-dashed border-white/10 px-6 py-12 text-center text-sm text-gray-400">
            No job emails found.
          </p>
        )}

        <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#151923]">
          {visibleEmails.map((email) => (
            <Link
              key={email.id}
              to={`/emails/${encodeURIComponent(email.id)}`}
              state={{ email }}
              className="flex items-center gap-4 border-b border-white/10 px-4 py-4 transition last:border-b-0 hover:bg-white/5 sm:px-5"
            >
              <p className="min-w-0 flex-1 truncate text-sm text-gray-200">{email.subject || "No subject"}</p>
              <span className="shrink-0 text-xs text-blue-300">{email.source}</span>
              <time className="shrink-0 text-xs text-gray-500">{formatReceivedAt(email.receivedAt)}</time>
            </Link>
          ))}
        </section>

        {nextPageToken && (
          <button
            type="button"
            onClick={loadMoreEmails}
            disabled={loadingMore}
            className="mt-6 rounded-lg border border-white/10 px-4 py-2 text-sm text-gray-300 hover:bg-white/5 disabled:opacity-50"
          >
            {loadingMore ? "Loading more..." : "Load more"}
          </button>
        )}
      </div>
    </main>
  );
}
