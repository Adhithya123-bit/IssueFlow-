export default function TeamWorkloadCard({
  workload = [],
  isLoading = false,
  error = '',
}) {
  return (
    <section className="glass-card p-6">
      <div>
        <h2 className="text-lg font-semibold text-white">Team Workload</h2>
        <p className="text-xs text-slate-400">
          Issue assignment and completion breakdown across project members.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
        >
          {error}
        </div>
      )}

      {isLoading ? (
        <div className="mt-4 space-y-3">
          {[1, 2].map((item) => (
            <div
              key={item}
              className="h-16 animate-pulse rounded-xl border border-slate-800 bg-slate-950/70"
            />
          ))}
        </div>
      ) : workload.length === 0 ? (
        <p className="mt-4 text-sm text-slate-400">No team workload data available.</p>
      ) : (
        <div className="mt-5 space-y-4">
          {workload.map((entry) => (
            <div
              key={entry.user._id}
              className="glass-panel p-4"
            >
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-white">{entry.user.name}</span>
                  <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300">
                    {entry.isOwner ? 'Owner' : 'Member'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
                  <span>
                    Assigned: <strong className="text-slate-200">{entry.assignedCount}</strong>
                  </span>
                  <span>
                    Completed: <strong className="text-emerald-300">{entry.completedCount}</strong>
                  </span>
                  <span>
                    Pending: <strong className="text-amber-300">{entry.pendingCount}</strong>
                  </span>
                  <span>
                    Completion:{' '}
                    <strong className="text-indigo-300">{entry.completionPercentage}%</strong>
                  </span>
                </div>
              </div>

              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800/80">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-blue-500 to-violet-500 transition-all"
                  style={{ width: `${entry.completionPercentage}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
