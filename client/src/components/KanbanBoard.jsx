import { Link } from 'react-router-dom';
import { IssuePriorityBadge } from './IssueBadges';

const COLUMNS = [
  { key: 'todo', label: 'To Do', accent: 'border-t-slate-500' },
  { key: 'in_progress', label: 'In Progress', accent: 'border-t-indigo-500' },
  { key: 'in_review', label: 'In Review', accent: 'border-t-amber-500' },
  { key: 'done', label: 'Done', accent: 'border-t-emerald-500' },
];

const formatDate = (value) => {
  if (!value) return 'No due date';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'No due date';
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
};

export default function KanbanBoard({
  issues = [],
  updatingIssueId = '',
  onStatusChange,
}) {
  return (
    <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {COLUMNS.map((col) => {
        const colIssues = issues.filter((issue) => issue.status === col.key);

        return (
          <section
            key={col.key}
            aria-label={`${col.label} column`}
            className={`glass-card flex flex-col border-t-2 ${col.accent} p-4`}
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">{col.label}</h2>
              <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-xs font-medium text-slate-300">
                {colIssues.length}
              </span>
            </div>

            {colIssues.length === 0 ? (
              <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-white/10 p-6 text-center text-xs text-slate-500">
                No issues in {col.label}
              </div>
            ) : (
              <div className="space-y-3">
                {colIssues.map((issue) => {
                  const isUpdating = updatingIssueId === issue._id;

                  return (
                    <article
                      key={issue._id}
                      className="glass-panel p-4 transition hover:border-indigo-400/35"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          to={`/issues/${issue._id}`}
                          className="text-sm font-semibold text-white hover:text-indigo-300"
                        >
                          {issue.title}
                        </Link>
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-center gap-2">
                        <IssuePriorityBadge priority={issue.priority} />
                        <span className="text-xs text-slate-500">
                          Due: {formatDate(issue.dueDate)}
                        </span>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
                        <span className="truncate text-xs text-slate-400">
                          {issue.assignee?.name || 'Unassigned'}
                        </span>

                        <select
                          aria-label={`Change status for ${issue.title}`}
                          value={issue.status}
                          disabled={isUpdating}
                          onChange={(e) => onStatusChange(issue._id, e.target.value)}
                          className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none disabled:opacity-50"
                        >
                          <option value="todo">To Do</option>
                          <option value="in_progress">In Progress</option>
                          <option value="in_review">In Review</option>
                          <option value="done">Done</option>
                        </select>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
