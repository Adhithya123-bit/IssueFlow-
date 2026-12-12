import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import AppLayout from '../components/AppLayout';
import ProjectStatusBadge from '../components/ProjectStatusBadge';
import ProjectFormModal from '../components/ProjectFormModal';
import TeamWorkloadCard from '../components/TeamWorkloadCard';
import { useAuth } from '../context/AuthContext';
import {
  addProjectMember,
  deleteProject,
  fetchProjectById,
  fetchProjectWorkload,
  removeProjectMember,
  updateProject,
} from '../api/projects';

const formatDate = (value) => {
  if (!value) return 'Not set';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not set';
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export default function ProjectDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [project, setProject] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const [memberEmail, setMemberEmail] = useState('');
  const [isAddingMember, setIsAddingMember] = useState(false);
  const [removingUserId, setRemovingUserId] = useState('');

  const [workload, setWorkload] = useState([]);
  const [isLoadingWorkload, setIsLoadingWorkload] = useState(true);
  const [workloadError, setWorkloadError] = useState('');

  const loadWorkload = useCallback(async () => {
    setIsLoadingWorkload(true);
    setWorkloadError('');
    try {
      const data = await fetchProjectWorkload(id);
      setWorkload(data);
    } catch (err) {
      setWorkloadError(err.response?.data?.message || 'Unable to load team workload.');
    } finally {
      setIsLoadingWorkload(false);
    }
  }, [id]);

  const loadProject = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await fetchProjectById(id);
      setProject(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load project details.');
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadProject();
    loadWorkload();
  }, [loadProject, loadWorkload]);

  const isOwner = Boolean(project && user && project.owner?._id === user.id);

  const handleUpdateProject = async (payload) => {
    const updated = await updateProject(id, payload);
    setProject(updated);
    setFeedback({ type: 'success', message: 'Project updated successfully.' });
  };

  const handleDeleteProject = async () => {
    if (isDeleting) return;
    const confirmed = window.confirm(
      `Are you sure you want to delete "${project?.name}"? This action cannot be undone.`
    );
    if (!confirmed) return;

    setIsDeleting(true);
    try {
      await deleteProject(id);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to delete project.',
      });
      setIsDeleting(false);
    }
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    if (isAddingMember) return;

    const email = memberEmail.trim();
    if (!email) {
      setFeedback({ type: 'error', message: 'Please enter a team member email address.' });
      return;
    }

    setIsAddingMember(true);
    setFeedback({ type: '', message: '' });

    try {
      const updated = await addProjectMember(id, email);
      setProject(updated);
      setMemberEmail('');
      setFeedback({ type: 'success', message: `Added ${email} to the project.` });
      loadWorkload();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Unable to add team member.',
      });
    } finally {
      setIsAddingMember(false);
    }
  };

  const handleRemoveMember = async (memberId, memberName) => {
    if (removingUserId) return;
    setRemovingUserId(memberId);
    setFeedback({ type: '', message: '' });

    try {
      const updated = await removeProjectMember(id, memberId);
      setProject(updated);
      setFeedback({ type: 'success', message: `Removed ${memberName} from the project.` });
      loadWorkload();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Unable to remove team member.',
      });
    } finally {
      setRemovingUserId('');
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="mb-6">
          <Link
            to="/dashboard"
            className="text-sm font-medium text-indigo-400 hover:text-indigo-300"
          >
            &larr; Back to Projects
          </Link>
        </div>

        {isLoading ? (
          <div className="h-64 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/60 p-6" />
        ) : error ? (
          <div
            role="alert"
            className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-6 text-sm text-rose-300"
          >
            {error}
          </div>
        ) : project ? (
          <div className="space-y-6">
            {feedback.message && (
              <div
                role={feedback.type === 'error' ? 'alert' : 'status'}
                className={`rounded-lg border px-4 py-3 text-sm ${
                  feedback.type === 'error'
                    ? 'border-rose-500/40 bg-rose-500/10 text-rose-300'
                    : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                }`}
              >
                {feedback.message}
              </div>
            )}

            <section className="glass-card p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <h1 className="text-2xl font-bold tracking-tight text-white">
                      {project.name}
                    </h1>
                    <ProjectStatusBadge status={project.status} />
                  </div>
                  <p className="mt-3 whitespace-pre-line text-sm text-slate-300">
                    {project.description || 'No description provided.'}
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap gap-2.5">
                  <Link
                    to={`/projects/${project._id}/issues`}
                    className="rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
                  >
                    View Issues &rarr;
                  </Link>
                  {isOwner && (
                    <>
                      <button
                        type="button"
                        onClick={() => setIsEditOpen(true)}
                        className="rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700"
                      >
                        Edit Project
                      </button>
                      <button
                        type="button"
                        onClick={handleDeleteProject}
                        disabled={isDeleting}
                        className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 disabled:opacity-60"
                      >
                        {isDeleting ? 'Deleting...' : 'Delete'}
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="mt-6 grid gap-4 border-t border-slate-800 pt-5 text-sm sm:grid-cols-3">
                <div>
                  <p className="text-xs uppercase tracking-wider text-slate-500">Owner</p>
                  <p className="mt-1 font-medium text-white">{project.owner?.name}</p>
                  <p className="text-xs text-slate-400">{project.owner?.email}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wider text-slate-500">Start Date</p>
                  <p className="mt-1 text-slate-200">{formatDate(project.startDate)}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wider text-slate-500">Due Date</p>
                  <p className="mt-1 text-slate-200">{formatDate(project.dueDate)}</p>
                </div>
              </div>
            </section>

            <section className="glass-card p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-white">Team Members</h2>
                  <p className="text-xs text-slate-400">
                    {project.members?.length || 0} collaborator
                    {project.members?.length === 1 ? '' : 's'} (plus owner)
                  </p>
                </div>

                {isOwner && (
                  <form onSubmit={handleAddMember} className="flex w-full gap-2 sm:w-auto">
                    <input
                      type="email"
                      value={memberEmail}
                      onChange={(e) => setMemberEmail(e.target.value)}
                      placeholder="Add member by email..."
                      className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 sm:w-64"
                    />
                    <button
                      type="submit"
                      disabled={isAddingMember}
                      className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-60"
                    >
                      {isAddingMember ? 'Adding...' : 'Add'}
                    </button>
                  </form>
                )}
              </div>

              <ul className="mt-5 divide-y divide-slate-800">
                <li className="flex items-center justify-between py-3">
                  <div>
                    <p className="text-sm font-medium text-white">{project.owner?.name}</p>
                    <p className="text-xs text-slate-400">{project.owner?.email}</p>
                  </div>
                  <span className="rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-xs font-medium text-indigo-300">
                    Owner
                  </span>
                </li>

                {project.members?.length === 0 ? (
                  <li className="py-4 text-sm text-slate-400">
                    No additional team members yet.
                  </li>
                ) : (
                  project.members.map((member) => (
                    <li key={member._id} className="flex items-center justify-between py-3">
                      <div>
                        <p className="text-sm font-medium text-white">{member.name}</p>
                        <p className="text-xs text-slate-400">{member.email}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-xs text-slate-300">
                          Member
                        </span>
                        {isOwner && (
                          <button
                            type="button"
                            onClick={() => handleRemoveMember(member._id, member.name)}
                            disabled={removingUserId === member._id}
                            className="text-xs font-medium text-rose-400 hover:text-rose-300 disabled:opacity-50"
                          >
                            {removingUserId === member._id ? 'Removing...' : 'Remove'}
                          </button>
                        )}
                      </div>
                    </li>
                  ))
                )}
              </ul>
            </section>

            <TeamWorkloadCard
              workload={workload}
              isLoading={isLoadingWorkload}
              error={workloadError}
            />
          </div>
        ) : null}
      </div>

      <ProjectFormModal
        isOpen={isEditOpen}
        initialProject={project}
        onClose={() => setIsEditOpen(false)}
        onSubmit={handleUpdateProject}
      />
    </AppLayout>
  );
}
