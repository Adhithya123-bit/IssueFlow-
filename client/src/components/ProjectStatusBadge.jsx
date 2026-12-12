const STATUS_STYLES = {
  active: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  completed: 'border-indigo-500/30 bg-indigo-500/10 text-indigo-300',
  archived: 'border-slate-600/50 bg-slate-700/30 text-slate-300',
};

export default function ProjectStatusBadge({ status }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.active;
  const label = status ? status.charAt(0).toUpperCase() + status.slice(1) : 'Active';

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${style}`}
    >
      {label}
    </span>
  );
}
