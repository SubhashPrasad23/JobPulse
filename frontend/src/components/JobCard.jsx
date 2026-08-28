import { formatReceivedAt } from "../lib/formatters";

function getSalaryText(salary) {
  return salary?.displayText || "Salary not provided";
}

function getLocationText(location) {
  return Array.isArray(location) && location.length > 0 ? location.join(", ") : "Location not provided";
}

export function JobCard({ job }) {
  return (
    <article className="flex h-full flex-col rounded-2xl border border-white/10 bg-[#151923] p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 className="font-semibold leading-8 text-white">{job.title || "Role not provided"}</h2>
      </div>
      <dl className="mt-6 space-y-4 ">
        <div>
          <dt className="text-xs uppercase tracking-[0.14em] text-gray-500">Company</dt>
          <dd className="mt-1 text-sm text-gray-200">{job.company || "Company not provided"}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-[0.14em] text-gray-500">Location</dt>
          <dd className="mt-1 text-sm text-gray-200">{getLocationText(job.location)}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-[0.14em] text-gray-500">Salary</dt>
          <dd className="mt-1 text-sm text-emerald-300">{getSalaryText(job.salary)}</dd>
        </div>
      </dl>

      {job.skills?.length > 0 && (
        <div className="mt-6">
          <h3 className="text-xs uppercase tracking-[0.14em] text-gray-500">Skills</h3>
          <div className="mt-2 flex flex-wrap gap-2">
            {job.skills.map((skill) => (
              <span key={skill} className="rounded-md bg-white/5 px-2.5 py-1 text-xs text-gray-300">
                {skill}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="mt-auto">
        <div className="mt-3 border-t border-white/10 pt-5">
        <p className="text-xs text-gray-500">Received {formatReceivedAt(job.dateReceived)}</p>
        {job.applyLink ? (
          <div className="mt-4">
            <a
              href={job.applyLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex rounded-lg bg-blue-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-400"
            >
              View & Apply
            </a>
          </div>
        ) : (
          <p className="mt-4 text-sm text-gray-400">Apply link not provided</p>
        )}
      </div>
      </div>
    </article>
  );
}
