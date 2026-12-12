import Activity from '../models/Activity.js';
import Issue from '../models/Issue.js';
import Project from '../models/Project.js';
import { isProjectAccessible, isValidObjectId } from '../utils/projectAccess.js';

const parsePagination = (query) => {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(query.limit, 10) || 15));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

export const getIssueActivities = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ status: 'error', message: 'Invalid issue ID.' });
    }

    const issue = await Issue.findById(id).populate('project', 'owner members');
    if (!issue) {
      return res.status(404).json({ status: 'error', message: 'Issue not found.' });
    }

    if (!issue.project || !isProjectAccessible(issue.project, req.user.id)) {
      return res.status(403).json({
        status: 'error',
        message: 'You do not have permission to view activities for this issue.',
      });
    }

    const { page, limit, skip } = parsePagination(req.query);
    const filter = { issue: issue._id };

    const [activities, total] = await Promise.all([
      Activity.find(filter)
        .populate('actor', 'name email role')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Activity.countDocuments(filter),
    ]);

    return res.status(200).json({
      status: 'success',
      activities,
      pagination: {
        page,
        limit,
        total,
        hasMore: skip + activities.length < total,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const getProjectActivities = async (req, res, next) => {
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
        message: 'You do not have permission to view activities for this project.',
      });
    }

    const { page, limit, skip } = parsePagination(req.query);
    const filter = { project: project._id };

    const [activities, total] = await Promise.all([
      Activity.find(filter)
        .populate('actor', 'name email role')
        .populate('issue', 'title')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Activity.countDocuments(filter),
    ]);

    return res.status(200).json({
      status: 'success',
      activities,
      pagination: {
        page,
        limit,
        total,
        hasMore: skip + activities.length < total,
      },
    });
  } catch (error) {
    return next(error);
  }
};
