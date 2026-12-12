import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import AppLayout from '../components/AppLayout';
import IssueFormModal from '../components/IssueFormModal';
import ActivityTimeline from '../components/ActivityTimeline';
import { IssuePriorityBadge, IssueStatusBadge } from '../components/IssueBadges';
import { useAuth } from '../context/AuthContext';
import { fetchIssueActivities } from '../api/activities';
import {
  assignIssue,
  createIssueComment,
  deleteIssue,
  fetchIssueById,
  fetchIssueComments,
  updateIssue,
  updateIssueStatus,
} from '../api/issues';

const formatDateTime = (value) => {
  if (!value) return 'Not set';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not set';
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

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

export default function IssueDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [issue, setIssue] = useState(null);
  const [comments, setComments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [isAssigning, setIsAssigning] = useState(false);

  const [commentText, setCommentText] = useState('');
  const [isPostingComment, setIsPostingComment] = useState(false);

  const [activities, setActivities] = useState([]);
  const [activityPage, setActivityPage] = useState(1);
  const [hasMoreActivities, setHasMoreActivities] = useState(false);
  const [isLoadingActivities, setIsLoadingActivities] = useState(true);
  const [isLoadingMoreActivities, setIsLoadingMoreActivities] = useState(false);
  const [activityError, setActivityError] = useState('');

  const loadActivities = useCallback(
    async (targetPage = 1, append = false) => {
      if (append) {
        setIsLoadingMoreActivities(true);
      } else {
        setIsLoadingActivities(true);
      }
      setActivityError('');
      try {
        const data = await fetchIssueActivities(id, { page: targetPage, limit: 10 });
        setActivities((prev) => (append ? [...prev, ...data.activities] : data.activities));
        setActivityPage(targetPage);
        setHasMoreActivities(Boolean(data.pagination?.hasMore));
      } catch (err) {
        setActivityError(err.response?.data?.message || 'Failed to load activity timeline.');
      } finally {
        setIsLoadingActivities(false);
        setIsLoadingMoreActivities(false);
      }
    },
    [id]
  );

  const loadIssueAndComments = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const [issueData, commentsData] = await Promise.all([
        fetchIssueById(id),
        fetchIssueComments(id),
      ]);
      setIssue(issueData);
      setComments(commentsData);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load issue details.');
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadIssueAndComments();
    loadActivities(1, false);
  }, [loadIssueAndComments, loadActivities]);

  const projectUsers = useMemo(() => {
    if (!issue?.project) return [];
    const list = [];
    if (issue.project.owner) list.push(issue.project.owner);
    if (Array.isArray(issue.project.members)) {
      issue.project.members.forEach((m) => {
        if (!list.some((u) => u._id === m._id)) list.push(m);
      });
    }
    return list;
  }, [issue]);

  const canEditOrDelete = Boolean(
    issue &&
      user &&
      (issue.project?.owner?._id === user.id || issue.reporter?._id === user.id)
  );

  const handleUpdateIssue = async (payload) => {
    const updated = await updateIssue(id, payload);
    setIssue(updated);
    setFeedback({ type: 'success', message: 'Issue updated successfully.' });
    loadActivities(1, false);
  };

  const handleDeleteIssue = async () => {
    if (isDeleting) return;
    const confirmed = window.confirm(`Delete issue "${issue?.title}"? This cannot be undone.`);
    if (!confirmed) return;

    setIsDeleting(true);
    try {
      const projectId = issue.project?._id;
      await deleteIssue(id);
      navigate(projectId ? `/projects/${projectId}/issues` : '/dashboard', { replace: true });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to delete issue.',
      });
      setIsDeleting(false);
    }
  };

  const handleStatusChange = async (e) => {
    const nextStatus = e.target.value;
    if (isUpdatingStatus || !nextStatus) return;

    setIsUpdatingStatus(true);
    setFeedback({ type: '', message: '' });
    try {
      const updated = await updateIssueStatus(id, nextStatus);
      setIssue(updated);
      setFeedback({ type: 'success', message: 'Issue status updated.' });
      loadActivities(1, false);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to update status.',
      });
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleAssigneeChange = async (e) => {
    const nextAssignee = e.target.value;
    if (isAssigning) return;

    setIsAssigning(true);
    setFeedback({ type: '', message: '' });
    try {
      const updated = await assignIssue(id, nextAssignee || null);
      setIssue(updated);
      setFeedback({ type: 'success', message: 'Issue assignment updated.' });
      loadActivities(1, false);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to update assignee.',
      });
    } finally {
      setIsAssigning(false);
    }
  };

  const handlePostComment = async (e) => {
    e.preventDefault();
    if (isPostingComment) return;

    const trimmed = commentText.trim();
    if (!trimmed) {
      setFeedback({ type: 'error', message: 'Comment cannot be empty.' });
      return;
    }

    setIsPostingComment(true);
    setFeedback({ type: '', message: '' });
    try {
      const created = await createIssueComment(id, trimmed);
      setComments((prev) => [...prev, created]);
      setCommentText('');
      loadActivities(1, false);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Unable to post comment.',
      });
    } finally {
      setIsPostingComment(false);
    }
  };

  return (
    <AppLayout>
      <div className="mx-auto max-w-5xl">
        {issue?.project && (
          <div className="mb-6 flex items-center gap-2 text-sm">
            <Link to="/dashboard" className="text-indigo-400 hover:text-indigo-300">
              Projects
            </Link>
            <span className="text-slate-600">/</span>
            <Link
              to={`/projects/${issue.project._id}/issues`}
              className="text-indigo-400 hover:text-indigo-300"
            >
              {issue.project.name} Issues
            </Link>
            <span className="text-slate-600">/</span>
            <span className="truncate text-slate-300">{issue.title}</span>
          </div>
        )}

        {isLoading ? (
          <div className="h-72 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/60" />
        ) : error ? (
          <div
            role="alert"
            className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-6 text-sm text-rose-300"
          >
            {error}
          </div>
        ) : issue ? (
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
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="text-2xl font-bold tracking-tight text-white">
                      {issue.title}
                    </h1>
                    <IssuePriorityBadge priority={issue.priority} />
                    <IssueStatusBadge status={issue.status} />
                  </div>
                  <p className="mt-4 whitespace-pre-line text-sm text-slate-300">
                    {issue.description || 'No description provided.'}
                  </p>
                </div>

                {canEditOrDelete && (
                  <div className="flex shrink-0 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setIsEditOpen(true)}
                      className="rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700"
                    >
                      Edit Issue
                    </button>
                    <button
                      type="button"
                      onClick={handleDeleteIssue}
                      disabled={isDeleting}
                      className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 disabled:opacity-60"
                    >
                      {isDeleting ? 'Deleting...' : 'Delete'}
                    </button>
                  </div>
                )}
              </div>

              <div className="mt-6 grid gap-4 border-t border-slate-800 pt-5 text-sm sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label htmlFor="quick-status" className="block text-xs uppercase tracking-wider text-slate-500">
                    Status
                  </label>
                  <select
                    id="quick-status"
                    value={issue.status}
                    onChange={handleStatusChange}
                    disabled={isUpdatingStatus}
                    className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="todo">To Do</option>
                    <option value="in_progress">In Progress</option>
                    <option value="in_review">In Review</option>
                    <option value="done">Done</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="quick-assignee" className="block text-xs uppercase tracking-wider text-slate-500">
                    Assignee
                  </label>
                  <select
                    id="quick-assignee"
                    value={issue.assignee?._id || ''}
                    onChange={handleAssigneeChange}
                    disabled={isAssigning}
                    className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="">Unassigned</option>
                    {projectUsers.map((member) => (
                      <option key={member._id} value={member._id}>
                        {member.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <p className="text-xs uppercase tracking-wider text-slate-500">Reporter</p>
                  <p className="mt-1.5 font-medium text-slate-200">{issue.reporter?.name}</p>
                  <p className="text-xs text-slate-400">{issue.reporter?.email}</p>
                </div>

                <div>
                  <p className="text-xs uppercase tracking-wider text-slate-500">Due Date</p>
                  <p className="mt-1.5 text-slate-200">{formatDate(issue.dueDate)}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Created: {formatDateTime(issue.createdAt)}
                  </p>
                  <p className="text-xs text-slate-500">
                    Updated: {formatDateTime(issue.updatedAt)}
                  </p>
                </div>
              </div>
            </section>

            <section className="glass-card p-6">
              <h2 className="text-lg font-semibold text-white">
                Comments ({comments.length})
              </h2>

              <div className="mt-4 space-y-4">
                {comments.length === 0 ? (
                  <p className="text-sm text-slate-400">
                    No comments yet. Start the discussion below.
                  </p>
                ) : (
                  comments.map((comment) => (
                    <div
                      key={comment._id}
                      className="rounded-xl border border-slate-800 bg-slate-950 p-4"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-white">
                          {comment.author?.name || 'Unknown'}
                        </span>
                        <span className="text-slate-500">
                          {formatDateTime(comment.createdAt)}
                        </span>
                      </div>
                      <p className="mt-2 whitespace-pre-line text-sm text-slate-300">
                        {comment.content}
                      </p>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handlePostComment} className="mt-6 space-y-3">
                <label htmlFor="new-comment" className="block text-sm font-medium text-slate-300">
                  Add a comment
                </label>
                <textarea
                  id="new-comment"
                  rows={3}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Write an update or ask a question..."
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={isPostingComment}
                    className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isPostingComment ? 'Posting...' : 'Post comment'}
                  </button>
                </div>
              </form>
            </section>

            <ActivityTimeline
              activities={activities}
              isLoading={isLoadingActivities}
              isLoadingMore={isLoadingMoreActivities}
              hasMore={hasMoreActivities}
              error={activityError}
              onLoadMore={() => loadActivities(activityPage + 1, true)}
            />
          </div>
        ) : null}
      </div>

      <IssueFormModal
        isOpen={isEditOpen}
        initialIssue={issue}
        projectUsers={projectUsers}
        onClose={() => setIsEditOpen(false)}
        onSubmit={handleUpdateIssue}
      />
    </AppLayout>
  );
}
