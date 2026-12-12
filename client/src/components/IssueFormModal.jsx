import { useState } from 'react';

const toDateInputValue = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().split('T')[0];
};

function IssueFormInner({ initialIssue, projectUsers, onClose, onSubmit }) {
  const isEditMode = Boolean(initialIssue);

  const [formData, setFormData] = useState({
    title: initialIssue?.title || '',
    description: initialIssue?.description || '',
    assignee: initialIssue?.assignee?._id || '',
    priority: initialIssue?.priority || 'medium',
    status: initialIssue?.status || 'todo',
    dueDate: toDateInputValue(initialIssue?.dueDate),
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validate = () => {
    const errors = {};
    const title = formData.title.trim();

    if (!title) {
      errors.title = 'Issue title is required.';
    } else if (title.length < 3 || title.length > 150) {
      errors.title = 'Issue title must be between 3 and 150 characters.';
    }

    return errors;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    setApiError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setIsSubmitting(true);
    setApiError('');

    try {
      await onSubmit({
        title: formData.title.trim(),
        description: formData.description.trim(),
        assignee: formData.assignee || null,
        priority: formData.priority,
        status: formData.status,
        dueDate: formData.dueDate || null,
      });
      onClose();
    } catch (err) {
      setApiError(err.response?.data?.message || 'Unable to save issue. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="issue-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 id="issue-modal-title" className="text-lg font-semibold text-white">
            {isEditMode ? 'Edit Issue' : 'Create New Issue'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-lg px-2 py-1 text-sm text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            ✕
          </button>
        </div>

        {apiError && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
          >
            {apiError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          <div>
            <label htmlFor="issue-title" className="block text-sm font-medium text-slate-300">
              Title *
            </label>
            <input
              id="issue-title"
              name="title"
              type="text"
              value={formData.title}
              onChange={handleChange}
              placeholder="e.g. Fix token refresh race condition"
              className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
            {fieldErrors.title && (
              <p className="mt-1 text-xs text-rose-400">{fieldErrors.title}</p>
            )}
          </div>

          <div>
            <label htmlFor="issue-description" className="block text-sm font-medium text-slate-300">
              Description
            </label>
            <textarea
              id="issue-description"
              name="description"
              rows={3}
              value={formData.description}
              onChange={handleChange}
              placeholder="Steps to reproduce, acceptance criteria, or context"
              className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="issue-priority" className="block text-sm font-medium text-slate-300">
                Priority
              </label>
              <select
                id="issue-priority"
                name="priority"
                value={formData.priority}
                onChange={handleChange}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>

            <div>
              <label htmlFor="issue-status" className="block text-sm font-medium text-slate-300">
                Status
              </label>
              <select
                id="issue-status"
                name="status"
                value={formData.status}
                onChange={handleChange}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              >
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="in_review">In Review</option>
                <option value="done">Done</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="issue-assignee" className="block text-sm font-medium text-slate-300">
                Assignee
              </label>
              <select
                id="issue-assignee"
                name="assignee"
                value={formData.assignee}
                onChange={handleChange}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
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
              <label htmlFor="issue-dueDate" className="block text-sm font-medium text-slate-300">
                Due date
              </label>
              <input
                id="issue-dueDate"
                name="dueDate"
                type="date"
                value={formData.dueDate}
                onChange={handleChange}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting
                ? isEditMode
                  ? 'Saving...'
                  : 'Creating...'
                : isEditMode
                ? 'Save changes'
                : 'Create issue'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function IssueFormModal({
  isOpen,
  initialIssue = null,
  projectUsers = [],
  onClose,
  onSubmit,
}) {
  if (!isOpen) return null;

  return (
    <IssueFormInner
      key={initialIssue?._id || 'create'}
      initialIssue={initialIssue}
      projectUsers={projectUsers}
      onClose={onClose}
      onSubmit={onSubmit}
    />
  );
}
