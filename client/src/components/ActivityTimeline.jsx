const ACTION_META = {
  issue_created: { label: 'Created', dot: 'bg-emerald-400', badge: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/30' },
  issue_assigned: { label: 'Assigned', dot: 'bg-indigo-400', badge: 'text-indigo-300 bg-indigo-500/10 border-indigo-500/30' },
  issue_unassigned: { label: 'Unassigned', dot: 'bg-slate-400', badge: 'text-slate-300 bg-slate-700/30 border-slate-600/50' },
  status_changed: { label: 'Status', dot: 'bg-sky-400', badge: 'text-sky-300 bg-sky-500/10 border-sky-500/30' },
  priority_changed: { label: 'Priority', dot: 'bg-amber-400', badge: 'text-amber-300 bg-amber-500/10 border-amber-500/30' },
  issue_updated: { label: 'Updated', dot: 'bg-violet-400', badge: 'text-violet-300 bg-violet-500/10 border-violet-500/30' },
  due_date_changed: { label: 'Due Date', dot: 'bg-cyan-400', badge: 'text-cyan-300 bg-cyan-500/10 border-cyan-500/30' },
  comment_added: { label: 'Comment', dot: 'bg-teal-400', badge: 'text-teal-300 bg-teal-500/10 border-teal-500/30' },
  issue_deleted: { label: 'Deleted', dot: 'bg-rose-400', badge: 'text-rose-300 bg-rose-500/10 border-rose-500/30' },
};

const formatTimestamp = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export default function ActivityTimeline({
  activities = [],
  isLoading = false,
  isLoadingMore = false,
  hasMore = false,
  error = '',
  onLoadMore,
}) {
  return (
    <section className="glass-card p-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-white">Activity Timeline</h2>
        <span className="text-xs text-slate-400">{activities.length} shown</span>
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
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-14 animate-pulse rounded-xl border border-slate-800 bg-slate-950/70"
            />
          ))}
        </div>
      ) : activities.length === 0 ? (
        <p className="mt-4 text-sm text-slate-400">No activity recorded yet.</p>
      ) : (
        <ol className="mt-5 space-y-4 border-l border-slate-800 pl-5">
          {activities.map((activity) => {
            const meta = ACTION_META[activity.action] || ACTION_META.issue_updated;
            const prevVal = activity.metadata?.previous;
            const nextVal = activity.metadata?.next;

            return (
              <li key={activity._id} className="relative">
                <span
                  className={`absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-slate-900 ${meta.dot}`}
                />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${meta.badge}`}
                    >
                      {meta.label}
                    </span>
                    <span className="text-xs font-semibold text-white">
                      {activity.actor?.name || 'System'}
                    </span>
                  </div>
                  <time className="text-xs text-slate-500">
                    {formatTimestamp(activity.createdAt)}
                  </time>
                </div>

                <p className="mt-1 text-sm text-slate-300">{activity.description}</p>

                {(prevVal !== undefined || nextVal !== undefined) && (
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                    {prevVal !== undefined && (
                      <span className="rounded bg-slate-950 px-2 py-0.5 text-slate-400">
                        {prevVal === null ? 'Unassigned' : String(prevVal)}
                      </span>
                    )}
                    {prevVal !== undefined && nextVal !== undefined && <span>&rarr;</span>}
                    {nextVal !== undefined && (
                      <span className="rounded bg-slate-800 px-2 py-0.5 text-slate-200">
                        {nextVal === null ? 'Unassigned' : String(nextVal)}
                      </span>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}

      {hasMore && (
        <div className="mt-5 flex justify-center">
          <button
            type="button"
            onClick={onLoadMore}
            disabled={isLoadingMore}
            className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700 disabled:opacity-60"
          >
            {isLoadingMore ? 'Loading...' : 'Load more activity'}
          </button>
        </div>
      )}
    </section>
  );
}
