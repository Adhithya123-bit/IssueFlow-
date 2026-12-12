import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import AppLayout from '../components/AppLayout';
import IssueFormModal from '../components/IssueFormModal';
import KanbanBoard from '../components/KanbanBoard';
import { IssuePriorityBadge, IssueStatusBadge } from '../components/IssueBadges';
import { fetchProjectById } from '../api/projects';
import { createIssue, fetchProjectIssues, updateIssueStatus } from '../api/issues';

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

export default function ProjectIssuesPage() {
  const { projectId } = useParams();

  const [project, setProject] = useState(null);
  const [issues, setIssues] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [assigneeFilter, setAssigneeFilter] = useState('all');

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [viewMode, setViewMode] = useState('list'); // list | kanban
  const [updatingIssueId, setUpdatingIssueId] = useState('');

  const projectUsers = useMemo(() => {
    if (!project) return [];
    const list = [];
    if (project.owner) list.push(project.owner);
    if (Array.isArray(project.members)) {
      project.members.forEach((m) => {
        if (!list.some((u) => u._id === m._id)) list.push(m);
      });
    }
    return list;
  }, [project]);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const [projData, issuesData] = await Promise.all([
        project ? Promise.resolve(project) : fetchProjectById(projectId),
        fetchProjectIssues(projectId, {
          status: statusFilter,
          priority: priorityFilter,
          assignee: assigneeFilter,
          search,
        }),
      ]);
      if (!project) setProject(projData);
      setIssues(issuesData);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load project issues.');
    } finally {
      setIsLoading(false);
    }
  }, [projectId, project, statusFilter, priorityFilter, assigneeFilter, search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadData]);

  const handleCreateIssue = async (payload) => {
    const created = await createIssue(projectId, payload);
    setIssues((prev) => [created, ...prev]);
    setSuccessMessage(`Issue "${created.title}" created.`);
  };

  const handleKanbanStatusChange = async (issueId, nextStatus) => {
    setUpdatingIssueId(issueId);
    setError('');
    setSuccessMessage('');
    try {
      const updated = await updateIssueStatus(issueId, nextStatus);
      setIssues((prev) => prev.map((item) => (item._id === issueId ? updated : item)));
      setSuccessMessage(`Updated "${updated.title}" status.`);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to update issue status.');
    } finally {
      setUpdatingIssueId('');
    }
  };

  return (
    <AppLayout>
      <div>
        <div className="mb-4 flex items-center gap-2 text-sm">
          <Link to="/dashboard" className="text-indigo-400 hover:text-indigo-300">
            Projects
          </Link>
          <span className="text-slate-600">/</span>
          <Link to={`/projects/${projectId}`} className="text-indigo-400 hover:text-indigo-300">
            {project?.name || 'Project Details'}
          </Link>
          <span className="text-slate-600">/</span>
          <span className="text-slate-300">Issues</span>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              {project ? `${project.name} — Issues` : 'Project Issues'}
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Track, assign, and collaborate on issues for this project.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              role="group"
              aria-label="Issue view mode"
              className="inline-flex rounded-lg border border-slate-800 bg-slate-900 p-1"
            >
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                  viewMode === 'list'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                List
              </button>
              <button
                type="button"
                onClick={() => setViewMode('kanban')}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                  viewMode === 'kanban'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Kanban
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setSuccessMessage('');
                setIsCreateOpen(true);
              }}
              className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500"
            >
              + Create Issue
            </button>
          </div>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title..."
            className="rounded-lg border border-slate-800 bg-slate-900 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-800 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="all">All statuses</option>
            <option value="todo">To Do</option>
            <option value="in_progress">In Progress</option>
            <option value="in_review">In Review</option>
            <option value="done">Done</option>
          </select>

          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="rounded-lg border border-slate-800 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="all">All priorities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>

          <select
            aria-label="Filter by assignee"
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
            className="rounded-lg border border-slate-800 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="all">All assignees</option>
            <option value="unassigned">Unassigned</option>
            {projectUsers.map((member) => (
              <option key={member._id} value={member._id}>
                {member.name}
              </option>
            ))}
          </select>
        </div>

        {successMessage && (
          <div className="mt-5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
            {successMessage}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
          >
            {error}
          </div>
        )}

        {isLoading ? (
          <div className="mt-6 space-y-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-24 animate-pulse rounded-xl border border-slate-800 bg-slate-900/60"
              />
            ))}
          </div>
        ) : issues.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-12 text-center">
            <h2 className="text-base font-semibold text-white">No issues found</h2>
            <p className="mt-1 text-sm text-slate-400">
              {search || statusFilter !== 'all' || priorityFilter !== 'all' || assigneeFilter !== 'all'
                ? 'Try adjusting your search or filters.'
                : 'Create the first issue to start tracking work.'}
            </p>
          </div>
        ) : viewMode === 'kanban' ? (
          <KanbanBoard
            issues={issues}
            updatingIssueId={updatingIssueId}
            onStatusChange={handleKanbanStatusChange}
          />
        ) : (
          <div className="mt-6 space-y-3">
            {issues.map((issue) => (
              <Link
                key={issue._id}
                to={`/issues/${issue._id}`}
                className="glass-card block p-5 transition hover:border-indigo-400/40"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-semibold text-white">
                      {issue.title}
                    </h3>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                      <span>
                        Reporter: <span className="text-slate-200">{issue.reporter?.name || 'Unknown'}</span>
                      </span>
                      <span>
                        Assignee:{' '}
                        <span className="text-slate-200">
                          {issue.assignee?.name || 'Unassigned'}
                        </span>
                      </span>
                      <span>Due: {formatDate(issue.dueDate)}</span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <IssuePriorityBadge priority={issue.priority} />
                    <IssueStatusBadge status={issue.status} />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      <IssueFormModal
        isOpen={isCreateOpen}
        projectUsers={projectUsers}
        onClose={() => setIsCreateOpen(false)}
        onSubmit={handleCreateIssue}
      />
    </AppLayout>
  );
}
