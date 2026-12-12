import { Link } from 'react-router-dom';
import ProjectStatusBadge from './ProjectStatusBadge';

const formatDate = (value) => {
  if (!value) return 'No due date';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'No due date';
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export default function ProjectCard({ project }) {
  const memberCount = (project.members?.length || 0) + 1; // owner + invited members

  return (
    <Link
      to={`/projects/${project._id}`}
      className="glass-card group flex flex-col justify-between p-5 transition duration-200 hover:-translate-y-0.5 hover:border-indigo-400/40"
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-base font-semibold text-white group-hover:text-indigo-300">
            {project.name}
          </h3>
          <ProjectStatusBadge status={project.status} />
        </div>

        <p className="mt-2 line-clamp-2 text-sm text-slate-400">
          {project.description || 'No description provided.'}
        </p>
      </div>

      <div className="mt-5 border-t border-slate-800 pt-4 text-xs text-slate-400">
        <div className="flex items-center justify-between">
          <span>
            Owner: <span className="text-slate-200">{project.owner?.name || 'Unknown'}</span>
          </span>
          <span>
            {memberCount} {memberCount === 1 ? 'member' : 'members'}
          </span>
        </div>
        <div className="mt-1.5 text-slate-500">Due: {formatDate(project.dueDate)}</div>
      </div>
    </Link>
  );
}
