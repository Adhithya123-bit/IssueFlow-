import Issue, { ISSUE_PRIORITIES, ISSUE_STATUSES } from '../models/Issue.js';
import Project from '../models/Project.js';
import Comment from '../models/Comment.js';
import {
  escapeRegex,
  getIdString,
  isProjectAccessible,
  isProjectOwner,
  isValidObjectId,
  parseOptionalDate,
} from '../utils/projectAccess.js';

const USER_FIELDS = 'name email role';

const populateIssue = (query) =>
  query
    .populate({
      path: 'project',
      select: 'name owner members status',
      populate: [
        { path: 'owner', select: USER_FIELDS },
        { path: 'members', select: USER_FIELDS },
      ],
    })
    .populate('reporter', USER_FIELDS)
    .populate('assignee', USER_FIELDS);

const validateAssigneeForProject = (project, assigneeId) => {
  if (assigneeId === undefined) return { provided: false, value: undefined };
  if (assigneeId === null || assigneeId === '') return { provided: true, value: null };

  if (!isValidObjectId(assigneeId)) {
    return { error: 'Invalid assignee user ID.', statusCode: 400 };
  }

  if (!isProjectAccessible(project, assigneeId)) {
    return {
      error: 'Assignee must be the project owner or a member of this project.',
      statusCode: 400,
    };
  }

  return { provided: true, value: assigneeId };
};

const loadAccessibleIssue = async (issueId, userId) => {
  if (!isValidObjectId(issueId)) {
    return { error: 'Invalid issue ID.', statusCode: 400 };
  }

  const issue = await populateIssue(Issue.findById(issueId));
  if (!issue) {
    return { error: 'Issue not found.', statusCode: 404 };
  }

  if (!issue.project || !isProjectAccessible(issue.project, userId)) {
    return { error: 'You do not have permission to access this issue.', statusCode: 403 };
  }

  return { issue };
};

export const createIssue = async (req, res, next) => {
  try {
    const { projectId } = req.params;
    if (!isValidObjectId(projectId)) {
      return res.status(400).json({ status: 'error', message: 'Invalid project ID.' });
    }

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ status: 'error', message: 'Project not found.' });
    }

    if (!isProjectAccessible(project, req.user.id)) {
      return res.status(403).json({
        status: 'error',
        message: 'Only project owners and members can create issues in this project.',
      });
    }

    const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
    const description =
      typeof req.body.description === 'string' ? req.body.description.trim() : '';
    const priority = typeof req.body.priority === 'string' ? req.body.priority.trim() : 'medium';
    const status = typeof req.body.status === 'string' ? req.body.status.trim() : 'todo';

    if (!title || title.length < 3 || title.length > 150) {
      return res.status(400).json({
        status: 'error',
        message: 'Issue title must be between 3 and 150 characters.',
      });
    }

    if (!ISSUE_PRIORITIES.includes(priority)) {
      return res.status(400).json({
        status: 'error',
        message: 'Priority must be low, medium, high, or critical.',
      });
    }

    if (!ISSUE_STATUSES.includes(status)) {
      return res.status(400).json({
        status: 'error',
        message: 'Status must be todo, in_progress, in_review, or done.',
      });
    }

    const dueParsed = parseOptionalDate(req.body.dueDate, 'due date');
    if (dueParsed.error) {
      return res.status(400).json({ status: 'error', message: dueParsed.error });
    }

    const assigneeCheck = validateAssigneeForProject(project, req.body.assignee);
    if (assigneeCheck.error) {
      return res
        .status(assigneeCheck.statusCode)
        .json({ status: 'error', message: assigneeCheck.error });
    }

    // Always set project from URL param and reporter from authenticated user.
    const issue = await Issue.create({
      title,
      description,
      project: project._id,
      reporter: req.user.id,
      assignee: assigneeCheck.provided ? assigneeCheck.value : null,
      priority,
      status,
      dueDate: dueParsed.provided ? dueParsed.value : null,
    });

    const populated = await populateIssue(Issue.findById(issue._id));

    return res.status(201).json({
      status: 'success',
      issue: populated,
    });
  } catch (error) {
    return next(error);
  }
};

export const getProjectIssues = async (req, res, next) => {
  try {
    const { projectId } = req.params;
    if (!isValidObjectId(projectId)) {
      return res.status(400).json({ status: 'error', message: 'Invalid project ID.' });
    }

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ status: 'error', message: 'Project not found.' });
    }

    if (!isProjectAccessible(project, req.user.id)) {
      return res.status(403).json({
        status: 'error',
        message: 'You do not have permission to view issues in this project.',
      });
    }

    const filter = { project: project._id };

    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    if (status && status !== 'all') {
      if (!ISSUE_STATUSES.includes(status)) {
        return res.status(400).json({ status: 'error', message: 'Invalid status filter.' });
      }
      filter.status = status;
    }

    const priority = typeof req.query.priority === 'string' ? req.query.priority.trim() : '';
    if (priority && priority !== 'all') {
      if (!ISSUE_PRIORITIES.includes(priority)) {
        return res.status(400).json({ status: 'error', message: 'Invalid priority filter.' });
      }
      filter.priority = priority;
    }

    const assignee = typeof req.query.assignee === 'string' ? req.query.assignee.trim() : '';
    if (assignee && assignee !== 'all') {
      if (assignee === 'unassigned') {
        filter.assignee = null;
      } else if (!isValidObjectId(assignee)) {
        return res.status(400).json({ status: 'error', message: 'Invalid assignee filter.' });
      } else {
        filter.assignee = assignee;
      }
    }

    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    if (search) {
      filter.title = new RegExp(escapeRegex(search), 'i');
    }

    const issues = await populateIssue(Issue.find(filter).sort({ updatedAt: -1 }));

    return res.status(200).json({
      status: 'success',
      count: issues.length,
      issues,
    });
  } catch (error) {
    return next(error);
  }
};

export const getIssueById = async (req, res, next) => {
  try {
    const result = await loadAccessibleIssue(req.params.id, req.user.id);
    if (result.error) {
      return res.status(result.statusCode).json({ status: 'error', message: result.error });
    }

    return res.status(200).json({
      status: 'success',
      issue: result.issue,
    });
  } catch (error) {
    return next(error);
  }
};

export const updateIssue = async (req, res, next) => {
  try {
    const result = await loadAccessibleIssue(req.params.id, req.user.id);
    if (result.error) {
      return res.status(result.statusCode).json({ status: 'error', message: result.error });
    }

    const { issue } = result;
    const isOwner = isProjectOwner(issue.project, req.user.id);
    const isReporter = getIdString(issue.reporter) === req.user.id;

    if (!isOwner && !isReporter) {
      return res.status(403).json({
        status: 'error',
        message: 'Only the project owner or issue reporter can edit this issue.',
      });
    }

    if (req.body.title !== undefined) {
      const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
      if (!title || title.length < 3 || title.length > 150) {
        return res.status(400).json({
          status: 'error',
          message: 'Issue title must be between 3 and 150 characters.',
        });
      }
      issue.title = title;
    }

    if (req.body.description !== undefined) {
      issue.description =
        typeof req.body.description === 'string' ? req.body.description.trim() : '';
    }

    if (req.body.priority !== undefined) {
      const priority = typeof req.body.priority === 'string' ? req.body.priority.trim() : '';
      if (!ISSUE_PRIORITIES.includes(priority)) {
        return res.status(400).json({
          status: 'error',
          message: 'Priority must be low, medium, high, or critical.',
        });
      }
      issue.priority = priority;
    }

    if (req.body.status !== undefined) {
      const status = typeof req.body.status === 'string' ? req.body.status.trim() : '';
      if (!ISSUE_STATUSES.includes(status)) {
        return res.status(400).json({
          status: 'error',
          message: 'Status must be todo, in_progress, in_review, or done.',
        });
      }
      issue.status = status;
    }

    const dueParsed = parseOptionalDate(req.body.dueDate, 'due date');
    if (dueParsed.error) {
      return res.status(400).json({ status: 'error', message: dueParsed.error });
    }
    if (dueParsed.provided) {
      issue.dueDate = dueParsed.value;
    }

    const assigneeCheck = validateAssigneeForProject(issue.project, req.body.assignee);
    if (assigneeCheck.error) {
      return res
        .status(assigneeCheck.statusCode)
        .json({ status: 'error', message: assigneeCheck.error });
    }
    if (assigneeCheck.provided) {
      issue.assignee = assigneeCheck.value;
    }

    await issue.save();
    const populated = await populateIssue(Issue.findById(issue._id));

    return res.status(200).json({
      status: 'success',
      issue: populated,
    });
  } catch (error) {
    return next(error);
  }
};

export const deleteIssue = async (req, res, next) => {
  try {
    const result = await loadAccessibleIssue(req.params.id, req.user.id);
    if (result.error) {
      return res.status(result.statusCode).json({ status: 'error', message: result.error });
    }

    const { issue } = result;
    const isOwner = isProjectOwner(issue.project, req.user.id);
    const isReporter = getIdString(issue.reporter) === req.user.id;

    if (!isOwner && !isReporter) {
      return res.status(403).json({
        status: 'error',
        message: 'Only the project owner or issue reporter can delete this issue.',
      });
    }

    await Comment.deleteMany({ issue: issue._id });
    await issue.deleteOne();

    return res.status(200).json({
      status: 'success',
      message: 'Issue deleted successfully.',
    });
  } catch (error) {
    return next(error);
  }
};

export const updateIssueStatus = async (req, res, next) => {
  try {
    const result = await loadAccessibleIssue(req.params.id, req.user.id);
    if (result.error) {
      return res.status(result.statusCode).json({ status: 'error', message: result.error });
    }

    const status = typeof req.body.status === 'string' ? req.body.status.trim() : '';
    if (!ISSUE_STATUSES.includes(status)) {
      return res.status(400).json({
        status: 'error',
        message: 'Status must be todo, in_progress, in_review, or done.',
      });
    }

    result.issue.status = status;
    await result.issue.save();
    const populated = await populateIssue(Issue.findById(result.issue._id));

    return res.status(200).json({
      status: 'success',
      issue: populated,
    });
  } catch (error) {
    return next(error);
  }
};

export const assignIssue = async (req, res, next) => {
  try {
    const result = await loadAccessibleIssue(req.params.id, req.user.id);
    if (result.error) {
      return res.status(result.statusCode).json({ status: 'error', message: result.error });
    }

    const rawAssignee = req.body.assignee !== undefined ? req.body.assignee : null;
    const assigneeCheck = validateAssigneeForProject(result.issue.project, rawAssignee);
    if (assigneeCheck.error) {
      return res
        .status(assigneeCheck.statusCode)
        .json({ status: 'error', message: assigneeCheck.error });
    }

    result.issue.assignee = assigneeCheck.value;
    await result.issue.save();
    const populated = await populateIssue(Issue.findById(result.issue._id));

    return res.status(200).json({
      status: 'success',
      issue: populated,
    });
  } catch (error) {
    return next(error);
  }
};
