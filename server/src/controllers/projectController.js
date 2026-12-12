import mongoose from 'mongoose';
import Project, { PROJECT_STATUSES } from '../models/Project.js';
import User from '../models/User.js';
import Issue from '../models/Issue.js';

const USER_PUBLIC_FIELDS = 'name email role';
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const getIdString = (ref) => {
  if (!ref) return '';
  return ref._id ? ref._id.toString() : ref.toString();
};

const isProjectOwner = (project, userId) => getIdString(project.owner) === userId;

const isProjectAccessible = (project, userId) =>
  isProjectOwner(project, userId) ||
  project.members.some((member) => getIdString(member) === userId);

const populateProject = (query) =>
  query.populate('owner', USER_PUBLIC_FIELDS).populate('members', USER_PUBLIC_FIELDS);

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const parseOptionalDate = (value, fieldLabel) => {
  if (value === undefined) return { provided: false, value: undefined };
  if (value === null || value === '') return { provided: true, value: null };

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return { error: `Invalid ${fieldLabel} format.` };
  }
  return { provided: true, value: parsed };
};

export const createProject = async (req, res, next) => {
  try {
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    const description =
      typeof req.body.description === 'string' ? req.body.description.trim() : '';
    const status = typeof req.body.status === 'string' ? req.body.status.trim() : 'active';

    if (!name || name.length < 2 || name.length > 120) {
      return res.status(400).json({
        status: 'error',
        message: 'Project name must be between 2 and 120 characters.',
      });
    }

    if (!PROJECT_STATUSES.includes(status)) {
      return res.status(400).json({
        status: 'error',
        message: 'Status must be active, completed, or archived.',
      });
    }

    const startParsed = parseOptionalDate(req.body.startDate, 'start date');
    if (startParsed.error) {
      return res.status(400).json({ status: 'error', message: startParsed.error });
    }

    const dueParsed = parseOptionalDate(req.body.dueDate, 'due date');
    if (dueParsed.error) {
      return res.status(400).json({ status: 'error', message: dueParsed.error });
    }

    if (startParsed.value && dueParsed.value && dueParsed.value < startParsed.value) {
      return res.status(400).json({
        status: 'error',
        message: 'Due date cannot be earlier than start date.',
      });
    }

    // Always derive owner from authenticated user; never trust client-supplied owner IDs.
    const project = await Project.create({
      name,
      description,
      owner: req.user.id,
      members: [],
      status,
      startDate: startParsed.provided ? startParsed.value : null,
      dueDate: dueParsed.provided ? dueParsed.value : null,
    });

    const populated = await populateProject(Project.findById(project._id));

    return res.status(201).json({
      status: 'success',
      project: populated,
    });
  } catch (error) {
    return next(error);
  }
};

export const getProjects = async (req, res, next) => {
  try {
    const filter = {
      $or: [{ owner: req.user.id }, { members: req.user.id }],
    };

    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    if (status && status !== 'all') {
      if (!PROJECT_STATUSES.includes(status)) {
        return res.status(400).json({
          status: 'error',
          message: 'Invalid status filter.',
        });
      }
      filter.status = status;
    }

    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    if (search) {
      const pattern = new RegExp(escapeRegex(search), 'i');
      filter.$and = [{ $or: [{ name: pattern }, { description: pattern }] }];
    }

    const projects = await populateProject(Project.find(filter).sort({ updatedAt: -1 }));

    return res.status(200).json({
      status: 'success',
      count: projects.length,
      projects,
    });
  } catch (error) {
    return next(error);
  }
};

export const getProjectById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ status: 'error', message: 'Invalid project ID.' });
    }

    const project = await populateProject(Project.findById(id));
    if (!project) {
      return res.status(404).json({ status: 'error', message: 'Project not found.' });
    }

    if (!isProjectAccessible(project, req.user.id)) {
      return res.status(403).json({
        status: 'error',
        message: 'You do not have permission to view this project.',
      });
    }

    return res.status(200).json({
      status: 'success',
      project,
    });
  } catch (error) {
    return next(error);
  }
};

export const updateProject = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ status: 'error', message: 'Invalid project ID.' });
    }

    const project = await Project.findById(id);
    if (!project) {
      return res.status(404).json({ status: 'error', message: 'Project not found.' });
    }

    if (!isProjectOwner(project, req.user.id)) {
      return res.status(403).json({
        status: 'error',
        message: 'Only the project owner can update this project.',
      });
    }

    if (req.body.name !== undefined) {
      const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
      if (!name || name.length < 2 || name.length > 120) {
        return res.status(400).json({
          status: 'error',
          message: 'Project name must be between 2 and 120 characters.',
        });
      }
      project.name = name;
    }

    if (req.body.description !== undefined) {
      project.description =
        typeof req.body.description === 'string' ? req.body.description.trim() : '';
    }

    if (req.body.status !== undefined) {
      const status = typeof req.body.status === 'string' ? req.body.status.trim() : '';
      if (!PROJECT_STATUSES.includes(status)) {
        return res.status(400).json({
          status: 'error',
          message: 'Status must be active, completed, or archived.',
        });
      }
      project.status = status;
    }

    const startParsed = parseOptionalDate(req.body.startDate, 'start date');
    if (startParsed.error) {
      return res.status(400).json({ status: 'error', message: startParsed.error });
    }
    if (startParsed.provided) {
      project.startDate = startParsed.value;
    }

    const dueParsed = parseOptionalDate(req.body.dueDate, 'due date');
    if (dueParsed.error) {
      return res.status(400).json({ status: 'error', message: dueParsed.error });
    }
    if (dueParsed.provided) {
      project.dueDate = dueParsed.value;
    }

    if (project.startDate && project.dueDate && project.dueDate < project.startDate) {
      return res.status(400).json({
        status: 'error',
        message: 'Due date cannot be earlier than start date.',
      });
    }

    await project.save();
    const populated = await populateProject(Project.findById(project._id));

    return res.status(200).json({
      status: 'success',
      project: populated,
    });
  } catch (error) {
    return next(error);
  }
};

export const deleteProject = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ status: 'error', message: 'Invalid project ID.' });
    }

    const project = await Project.findById(id);
    if (!project) {
      return res.status(404).json({ status: 'error', message: 'Project not found.' });
    }

    if (!isProjectOwner(project, req.user.id)) {
      return res.status(403).json({
        status: 'error',
        message: 'Only the project owner can delete this project.',
      });
    }

    await project.deleteOne();

    return res.status(200).json({
      status: 'success',
      message: 'Project deleted successfully.',
    });
  } catch (error) {
    return next(error);
  }
};

export const addProjectMember = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ status: 'error', message: 'Invalid project ID.' });
    }

    const project = await Project.findById(id);
    if (!project) {
      return res.status(404).json({ status: 'error', message: 'Project not found.' });
    }

    if (!isProjectOwner(project, req.user.id)) {
      return res.status(403).json({
        status: 'error',
        message: 'Only the project owner can add team members.',
      });
    }

    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!email || !EMAIL_REGEX.test(email)) {
      return res.status(400).json({
        status: 'error',
        message: 'Please provide a valid user email address.',
      });
    }

    const userToAdd = await User.findOne({ email }).select('_id name email role');
    if (!userToAdd) {
      return res.status(404).json({
        status: 'error',
        message: 'No registered user found with that email address.',
      });
    }

    const userToAddId = userToAdd._id.toString();
    if (isProjectOwner(project, userToAddId)) {
      return res.status(400).json({
        status: 'error',
        message: 'Project owner is already part of the project.',
      });
    }

    const alreadyMember = project.members.some((memberId) => memberId.toString() === userToAddId);
    if (alreadyMember) {
      return res.status(409).json({
        status: 'error',
        message: 'User is already a member of this project.',
      });
    }

    project.members.push(userToAdd._id);
    await project.save();

    const populated = await populateProject(Project.findById(project._id));

    return res.status(200).json({
      status: 'success',
      project: populated,
    });
  } catch (error) {
    return next(error);
  }
};

export const removeProjectMember = async (req, res, next) => {
  try {
    const { id, userId } = req.params;
    if (!isValidObjectId(id) || !isValidObjectId(userId)) {
      return res.status(400).json({ status: 'error', message: 'Invalid project or user ID.' });
    }

    const project = await Project.findById(id);
    if (!project) {
      return res.status(404).json({ status: 'error', message: 'Project not found.' });
    }

    if (!isProjectOwner(project, req.user.id)) {
      return res.status(403).json({
        status: 'error',
        message: 'Only the project owner can remove team members.',
      });
    }

    const existsInMembers = project.members.some((memberId) => memberId.toString() === userId);
    if (!existsInMembers) {
      return res.status(404).json({
        status: 'error',
        message: 'User is not a member of this project.',
      });
    }

    project.members = project.members.filter((memberId) => memberId.toString() !== userId);
    await project.save();

    const populated = await populateProject(Project.findById(project._id));

    return res.status(200).json({
      status: 'success',
      project: populated,
    });
  } catch (error) {
    return next(error);
  }
};

export const getProjectWorkload = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ status: 'error', message: 'Invalid project ID.' });
    }

    const project = await populateProject(Project.findById(id));
    if (!project) {
      return res.status(404).json({ status: 'error', message: 'Project not found.' });
    }

    if (!isProjectAccessible(project, req.user.id)) {
      return res.status(403).json({
        status: 'error',
        message: 'You do not have permission to view workload for this project.',
      });
    }

    const stats = await Issue.aggregate([
      { $match: { project: project._id, assignee: { $ne: null } } },
      {
        $group: {
          _id: '$assignee',
          assignedCount: { $sum: 1 },
          completedCount: {
            $sum: { $cond: [{ $eq: ['$status', 'done'] }, 1, 0] },
          },
        },
      },
    ]);

    const statsByUserId = new Map(
      stats.map((s) => [s._id.toString(), { assigned: s.assignedCount, completed: s.completedCount }])
    );

    const participants = [];
    if (project.owner) {
      participants.push({ user: project.owner, isOwner: true });
    }
    for (const member of project.members || []) {
      if (getIdString(member) !== getIdString(project.owner)) {
        participants.push({ user: member, isOwner: false });
      }
    }

    const workload = participants.map(({ user, isOwner }) => {
      const userId = getIdString(user);
      const userStats = statsByUserId.get(userId) || { assigned: 0, completed: 0 };
      const pendingCount = userStats.assigned - userStats.completed;
      const completionPercentage =
        userStats.assigned > 0
          ? Math.round((userStats.completed / userStats.assigned) * 100)
          : 0;

      return {
        user: {
          _id: userId,
          name: user.name,
          email: user.email,
        },
        isOwner,
        assignedCount: userStats.assigned,
        completedCount: userStats.completed,
        pendingCount,
        completionPercentage,
      };
    });

    return res.status(200).json({
      status: 'success',
      workload,
    });
  } catch (error) {
    return next(error);
  }
};
