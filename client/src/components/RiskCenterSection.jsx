import { Link } from 'react-router-dom';
import { IssuePriorityBadge } from './IssueBadges';

const RISK_CATEGORY_STYLES = {
  critical: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
  high: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  medium: 'border-sky-500/35 bg-sky-500/15 text-sky-300',
  healthy: 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300',
};

const RISK_BARS = [
  { key: 'critical', label: 'Critical Risk', bar: 'bg-rose-500' },
  { key: 'high', label: 'High Risk', bar: 'bg-amber-400' },
  { key: 'medium', label: 'Medium Risk', bar: 'bg-sky-400' },
  { key: 'healthy', label: 'Healthy', bar: 'bg-emerald-500' },
];

const formatDate = (value) => {
  if (!value) return 'No due date';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'No due date';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
};

export default function RiskCenterSection({
  riskData,
  isLoading = false,
  error = '',
}) {
  const summary = riskData?.summary;
  const distribution = riskData?.riskDistribution;
  const flaggedIssues = riskData?.flaggedIssues || [];
  const workloadRisks = riskData?.workloadRisks || [];
  const totalActive = summary?.totalActiveIssues || 0;

  return (
    <section id="risk-center" className="glass-card p-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white">Issue Health &amp; Risk Center</h2>
          <p className="text-xs text-slate-400">
            Deterministic risk scoring across active (non-completed) issues in your projects.
          </p>
        </div>

        {!isLoading && summary && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-slate-300">
              Active issues: <strong className="text-white">{summary.totalActiveIssues}</strong>
            </span>
            <span className="rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-1 text-rose-300">
              Flagged: <strong>{summary.flaggedCount}</strong>
            </span>
            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-emerald-300">
              Healthy: <strong>{summary.healthyCount}</strong>
            </span>
          </div>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
        >
          {error}
        </div>
      )}

      {isLoading ? (
        <div className="mt-5 space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-xl bg-white/5" />
          ))}
        </div>
      ) : (
        <div className="mt-6 space-y-6">
          {/* Mini Stats & Risk Distribution */}
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="glass-panel grid grid-cols-3 gap-3 p-4 text-center">
              <div>
                <p className="text-xs text-slate-400">Overdue</p>
                <p className="mt-1 text-xl font-bold text-rose-300">{summary?.overdueCount ?? 0}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Due &le; 2d</p>
                <p className="mt-1 text-xl font-bold text-amber-300">{summary?.dueSoonCount ?? 0}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Unassigned</p>
                <p className="mt-1 text-xl font-bold text-sky-300">{summary?.unassignedCount ?? 0}</p>
              </div>
            </div>

            <div className="glass-panel p-4">
              <p className="text-xs font-medium text-slate-300">Risk Distribution</p>
              <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5 sm:grid-cols-4">
                {RISK_BARS.map((item) => {
                  const count = distribution?.[item.key] ?? 0;
                  const pct = totalActive > 0 ? Math.round((count / totalActive) * 100) : 0;
                  return (
                    <div key={item.key}>
                      <div className="flex justify-between text-[11px] text-slate-300">
                        <span>{item.label}</span>
                        <span>{count}</span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div className={`h-full rounded-full ${item.bar}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Team Workload Risks */}
          {workloadRisks.length > 0 && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                Team Workload Risks
              </h3>
              <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
                {workloadRisks.map((w) => (
                  <div
                    key={w.user._id}
                    className="flex items-center justify-between rounded-lg border border-amber-500/20 bg-slate-950/60 px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-white">{w.user.name}</p>
                      <p className="text-amber-200/80">{w.reasons.join(' • ')}</p>
                    </div>
                    <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 font-semibold text-amber-200">
                      {w.openCount} open
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Flagged Issues List */}
          <div>
            <h3 className="text-sm font-semibold text-white">
              Prioritized Risk Issues ({flaggedIssues.length})
            </h3>

            {flaggedIssues.length === 0 ? (
              <div className="mt-3 rounded-xl border border-dashed border-white/10 p-8 text-center text-sm text-slate-400">
                No active risk issues detected. All open issues are on track.
              </div>
            ) : (
              <div className="mt-3 space-y-2.5">
                {flaggedIssues.map((issue) => {
                  const catStyle =
                    RISK_CATEGORY_STYLES[issue.riskCategory] || RISK_CATEGORY_STYLES.medium;

                  return (
                    <Link
                      key={issue._id}
                      to={`/issues/${issue._id}`}
                      className="glass-panel block p-4 transition hover:border-indigo-400/40 hover:bg-white/5"
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="truncate text-sm font-semibold text-white">
                              {issue.title}
                            </span>
                            <IssuePriorityBadge priority={issue.priority} />
                          </div>

                          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                            <span>Project: {issue.project?.name || 'Project'}</span>
                            <span>
                              Assignee:{' '}
                              <span className="text-slate-200">
                                {issue.assignee?.name || 'Unassigned'}
                              </span>
                            </span>
                            <span>Due: {formatDate(issue.dueDate)}</span>
                          </div>

                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {issue.reasons.map((reason) => (
                              <span
                                key={reason}
                                className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-slate-300"
                              >
                                {reason}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <span
                            className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold capitalize ${catStyle}`}
                          >
                            {issue.riskCategory} ({issue.riskScore})
                          </span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
