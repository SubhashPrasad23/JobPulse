import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { JobCard } from "../../components/JobCard";
import { LoadingScreen } from "../../components/LoadingScreen";
import { useAuth } from "../../context/useAuth";
import { fetchJobEmail } from "../../lib/api";
import { formatReceivedAt } from "../../lib/formatters";

export function EmailJobsPage() {
  const { emailId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { logout: doLogout } = useAuth();
  const [email, setEmail] = useState(location.state?.email || null);
  const [loading, setLoading] = useState(!location.state?.email);
  const [error, setError] = useState("");


  async function handleLogout() {
    await doLogout();
    navigate("/login", { replace: true });
  }

  useEffect(() => {
    if (email) return;
    async function loadEmail() {
      try {
        const selectedEmail = await fetchJobEmail(emailId);
        setEmail(selectedEmail);
      } catch (requestError) {
        setError(requestError.message || "Could not load this job email.");
      } finally {
        setLoading(false);
      }
    }

    void loadEmail();
  }, [email, emailId]);

  if (loading) {
    return <LoadingScreen label="Loading jobs from this email" />;
  }

  if (error || !email) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#0f1117] px-4 text-white">
        <section className="w-full max-w-md rounded-2xl border border-white/10 bg-[#151923] p-6 text-center">
          <p className="text-sm text-red-300">{error || "Job email not found."}</p>
          <Link to="/dashboard" className="mt-5 inline-block text-sm text-blue-300 hover:text-blue-200">
            Back to dashboard
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#0f1117] px-6 py-6 text-white sm:px-8">
      <div className="mx-auto sm:max-w-4/5">
        <div className="flex items-center justify-between gap-4">
          <Link to="/dashboard" className="text-sm text-gray-400 hover:text-white">
            Back
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-lg border border-white/10 px-3 py-2 text-sm text-gray-300 hover:bg-white/5"
          >
            Logout
          </button>
        </div>
        <header className="mt-6 border-b border-white/10 pb-6">
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-full bg-blue-500/10 px-2.5 py-1 text-xs text-blue-300">{email.source}</span>
            <span className="text-sm text-gray-500">Received {formatReceivedAt(email.receivedAt)}</span>
          </div>
          <h1 className="mt-4 text-xl font-semibold leading-9 text-white sm:text-3xl">{email.subject || "Job email"}</h1>
          <p className="mt-2 text-sm text-gray-400">
            {email.jobs.length} {email.jobs.length === 1 ? "job" : "jobs"} found in this email
          </p>
        </header>
        {email.jobs.length === 0 ? (
          <p className="mt-8 rounded-xl border border-dashed border-white/10 px-6 py-12 text-center text-sm text-gray-400">
            No job.
          </p>
        ) : (
          <section className="mt-6 grid gap-5 lg:grid-cols-2 2xl:grid-cols-3">
            {email.jobs.map((job) => (
              <JobCard key={job.id} job={job} />
            ))}
          </section>
        )}
      </div>
    </main>
  );
}
