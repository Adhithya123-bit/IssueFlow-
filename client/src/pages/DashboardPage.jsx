import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AppLayout from '../components/AppLayout';
import ProjectCard from '../components/ProjectCard';
import ProjectFormModal from '../components/ProjectFormModal';
import RiskCenterSection from '../components/RiskCenterSection';
import { IssuePriorityBadge, IssueStatusBadge } from '../components/IssueBadges';
import { createProject, fetchProjects } from '../api/projects';
import {
  fetchDashboardOverview,
  fetchMyTasks,
  fetchRecentActivity,
  fetchRiskCenter,
} from '../api/dashboard';

const STATUS_OPTIONS = [
  { value: 'all', label: 'All statuses' },
  { value: 'active', label: 'Active' },
  { value: 'completed', label: 'Completed' },
  { value: 'archived', label: 'Archived' },
];

const STATUS_BREAKDOWN = [
  { key: 'todo', label: 'To Do', bar: 'bg-slate-400' },
  { key: 'in_progress', label: 'In Progress', bar: 'bg-gradient-to-r from-blue-500 to-indigo-500' },
  { key: 'in_review', label: 'In Review', bar: 'bg-amber-400' },
  { key: 'done', label: 'Done', bar: 'bg-emerald-500' },
];

const PRIORITY_BREAKDOWN = [
  { key: 'low', label: 'Low', bar: 'bg-slate-400' },
  { key: 'medium', label: 'Medium', bar: 'bg-sky-400' },
  { key: 'high', label: 'High', bar: 'bg-amber-400' },
  { key: 'critical', label: 'Critical', bar: 'bg-rose-500' },
];

const formatDate = (value) => {
  if (!value) return 'No due date';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'No due date';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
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

export default function DashboardPage() {
  const [projects, setProjects] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [isLoadingProjects, setIsLoadingProjects] = useState(true);
  const [projectsError, setProjectsError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const [overview, setOverview] = useState(null);
  const [myTasks, setMyTasks] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);
  const [riskData, setRiskData] = useState(null);
  const [isLoadingAnalytics, setIsLoadingAnalytics] = useState(true);
  const [analyticsError, setAnalyticsError] = useState('');

  const loadAnalytics = useCallback(async () => {
    setIsLoadingAnalytics(true);
    setAnalyticsError('');
    try {
      const [overviewData, tasksData, activityData, riskCenterData] = await Promise.all([
        fetchDashboardOverview(),
        fetchMyTasks(),
        fetchRecentActivity(),
        fetchRiskCenter(),
      ]);
      setOverview(overviewData);
      setMyTasks(tasksData);
      setRecentActivity(activityData);
      setRiskData(riskCenterData);
    } catch (err) {
      setAnalyticsError(err.response?.data?.message || 'Failed to load dashboard analytics.');
    } finally {
      setIsLoadingAnalytics(false);
    }
  }, []);

  const loadProjects = useCallback(async () => {
    setIsLoadingProjects(true);
    setProjectsError('');
    try {
      const data = await fetchProjects({ search, status: statusFilter });
      setProjects(data);
    } catch (err) {
      setProjectsError(err.response?.data?.message || 'Failed to load projects.');
    } finally {
      setIsLoadingProjects(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadProjects();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadProjects]);

  const handleCreateProject = async (payload) => {
    const created = await createProject(payload);
    setProjects((prev) => [created, ...prev]);
    setSuccessMessage(`Project "${created.name}" created.`);
    loadAnalytics();
  };

  const summary = overview?.summary;
  const totalIssuesForBars = summary?.totalIssues || 0;

  const summaryCards = [
    { label: 'Total Projects', value: summary?.totalProjects ?? 0, accent: 'text-white' },
    { label: 'Active Projects', value: summary?.activeProjects ?? 0, accent: 'text-emerald-300' },
    { label: 'Total Issues', value: summary?.totalIssues ?? 0, accent: 'text-white' },
    { label: 'Open Issues', value: summary?.openIssues ?? 0, accent: 'text-indigo-300' },
    { label: 'Completed Issues', value: summary?.completedIssues ?? 0, accent: 'text-emerald-300' },
    { label: 'Overdue Issues', value: summary?.overdueIssues ?? 0, accent: 'text-rose-300' },
  ];

  return (
    <AppLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">Workspace Dashboard</h1>
            <p className="mt-1 text-sm text-slate-400">
              Overview of your projects, issue health, assigned tasks, and team activity.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setSuccessMessage('');
              setIsCreateOpen(true);
            }}
            className="btn-primary"
          >
            + Create Project
          </button>
        </div>

        {analyticsError && (
          <div
            role="alert"
            className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
          >
            {analyticsError}
          </div>
        )}

        {/* Summary Cards */}
        <section aria-label="Summary metrics">
          {isLoadingAnalytics ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="glass-card h-24 animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {summaryCards.map((card) => (
                <div key={card.label} className="glass-card p-4">
                  <p className="text-xs font-medium text-slate-400">{card.label}</p>
                  <p className={`mt-2 text-2xl font-bold ${card.accent}`}>{card.value}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Smart Issue Health & Risk Center */}
        <RiskCenterSection
          riskData={riskData}
          isLoading={isLoadingAnalytics}
          error={analyticsError}
        />

        {/* Issue & Priority Statistics */}
        {!isLoadingAnalytics && overview && (
          <section className="grid gap-6 lg:grid-cols-2">
            <div className="glass-card p-6">
              <h2 className="text-base font-semibold text-white">Issue Status Distribution</h2>
              <div className="mt-4 space-y-3">
                {STATUS_BREAKDOWN.map((item) => {
                  const count = overview.statusDistribution?.[item.key] ?? 0;
                  const pct =
                    totalIssuesForBars > 0 ? Math.round((count / totalIssuesForBars) * 100) : 0;

                  return (
                    <div key={item.key}>
                      <div className="flex justify-between text-xs text-slate-300">
                        <span>{item.label}</span>
                        <span>
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-800/80">
                        <div className={`h-full rounded-full ${item.bar}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="glass-card p-6">
              <h2 className="text-base font-semibold text-white">Issue Priority Distribution</h2>
              <div className="mt-4 space-y-3">
                {PRIORITY_BREAKDOWN.map((item) => {
                  const count = overview.priorityDistribution?.[item.key] ?? 0;
                  const pct =
                    totalIssuesForBars > 0 ? Math.round((count / totalIssuesForBars) * 100) : 0;

                  return (
                    <div key={item.key}>
                      <div className="flex justify-between text-xs text-slate-300">
                        <span>{item.label}</span>
                        <span>
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-800/80">
                        <div className={`h-full rounded-full ${item.bar}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* My Tasks & Recent Activity */}
        <section className="grid gap-6 lg:grid-cols-2">
          <div className="glass-card p-6">
            <h2 className="text-base font-semibold text-white">My Tasks</h2>
            <p className="text-xs text-slate-400">Issues assigned to you across accessible projects.</p>

            {isLoadingAnalytics ? (
              <div className="mt-4 space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-14 animate-pulse rounded-xl bg-white/5" />
                ))}
              </div>
            ) : myTasks.length === 0 ? (
              <p className="mt-6 text-sm text-slate-400">No issues assigned to you yet.</p>
            ) : (
              <ul className="mt-4 divide-y divide-white/10">
                {myTasks.map((task) => (
                  <li key={task._id} className="py-3">
                    <Link
                      to={`/issues/${task._id}`}
                      className="-mx-2 block rounded-xl px-2 py-1.5 transition hover:bg-white/5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-sm font-medium text-white">{task.title}</span>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <IssuePriorityBadge priority={task.priority} />
                          <IssueStatusBadge status={task.status} />
                        </div>
                      </div>
                      <div className="mt-1 flex items-center justify-between text-xs text-slate-400">
                        <span>{task.project?.name || 'Project'}</span>
                        <span>Due: {formatDate(task.dueDate)}</span>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="glass-card p-6">
            <h2 className="text-base font-semibold text-white">Recent Activity</h2>
            <p className="text-xs text-slate-400">Latest updates across your projects.</p>

            {isLoadingAnalytics ? (
              <div className="mt-4 space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-14 animate-pulse rounded-xl bg-white/5" />
                ))}
              </div>
            ) : recentActivity.length === 0 ? (
              <p className="mt-6 text-sm text-slate-400">No recent activity recorded yet.</p>
            ) : (
              <ul className="mt-4 divide-y divide-white/10">
                {recentActivity.map((act) => {
                  const targetUrl = act.issue?._id
                    ? `/issues/${act.issue._id}`
                    : act.project?._id
                    ? `/projects/${act.project._id}`
                    : '/dashboard';

                  return (
                    <li key={act._id} className="py-3">
                      <Link
                        to={targetUrl}
                        className="-mx-2 block rounded-xl px-2 py-1.5 transition hover:bg-white/5"
                      >
                        <p className="text-sm text-slate-200">{act.description}</p>
                        <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
                          <span>
                            {act.actor?.name || 'System'}
                            {act.project?.name ? ` • ${act.project.name}` : ''}
                          </span>
                          <time>{formatTimestamp(act.createdAt)}</time>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

        {/* Projects Directory */}
        <section className="space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-xl font-bold tracking-tight text-white">Your Projects</h2>

            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search projects..."
                className="glass-input px-4 py-2 sm:w-64"
              />

              <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="glass-input px-4 py-2"
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value} className="bg-slate-900">
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {successMessage && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
              {successMessage}
            </div>
          )}

          {projectsError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
            >
              {projectsError}
            </div>
          )}

          {isLoadingProjects ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((item) => (
                <div key={item} className="glass-card h-44 animate-pulse p-5" />
              ))}
            </div>
          ) : projects.length === 0 ? (
            <div className="glass-card border-dashed p-12 text-center">
              <h3 className="text-base font-semibold text-white">No projects found</h3>
              <p className="mt-1 text-sm text-slate-400">
                {search || statusFilter !== 'all'
                  ? 'Try adjusting your search or status filter.'
                  : 'Get started by creating your first project.'}
              </p>
              {!search && statusFilter === 'all' && (
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(true)}
                  className="btn-primary mt-5"
                >
                  Create your first project
                </button>
              )}
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {projects.map((project) => (
                <ProjectCard key={project._id} project={project} />
              ))}
            </div>
          )}
        </section>
      </div>

      <ProjectFormModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSubmit={handleCreateProject}
      />
    </AppLayout>
  );
}
