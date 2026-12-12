const PRIORITY_STYLES = {
  low: 'border-slate-600/50 bg-slate-700/30 text-slate-300',
  medium: 'border-sky-500/30 bg-sky-500/10 text-sky-300',
  high: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  critical: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
};

const PRIORITY_LABELS = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  critical: 'Critical',
};

const STATUS_STYLES = {
  todo: 'border-slate-600/50 bg-slate-700/30 text-slate-300',
  in_progress: 'border-indigo-500/30 bg-indigo-500/15 text-indigo-300',
  in_review: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  done: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
};

const STATUS_LABELS = {
  todo: 'To Do',
  in_progress: 'In Progress',
  in_review: 'In Review',
  done: 'Done',
};

export function IssuePriorityBadge({ priority }) {
  const style = PRIORITY_STYLES[priority] || PRIORITY_STYLES.medium;
  const label = PRIORITY_LABELS[priority] || 'Medium';

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${style}`}
    >
      {label}
    </span>
  );
}

export function IssueStatusBadge({ status }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.todo;
  const label = STATUS_LABELS[status] || 'To Do';

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${style}`}
    >
      {label}
    </span>
  );
}
