import Comment from '../models/Comment.js';
import Issue from '../models/Issue.js';
import { isProjectAccessible, isValidObjectId } from '../utils/projectAccess.js';
import { notifyUsers, recordActivity } from '../services/activityNotificationService.js';

const loadIssueWithAccess = async (issueId, userId) => {
  if (!isValidObjectId(issueId)) {
    return { error: 'Invalid issue ID.', statusCode: 400 };
  }

  const issue = await Issue.findById(issueId).populate('project', 'owner members');
  if (!issue) {
    return { error: 'Issue not found.', statusCode: 404 };
  }

  if (!issue.project || !isProjectAccessible(issue.project, userId)) {
    return { error: 'You do not have permission to access comments on this issue.', statusCode: 403 };
  }

  return { issue };
};

export const createComment = async (req, res, next) => {
  try {
    const access = await loadIssueWithAccess(req.params.id, req.user.id);
    if (access.error) {
      return res.status(access.statusCode).json({ status: 'error', message: access.error });
    }

    const content = typeof req.body.content === 'string' ? req.body.content.trim() : '';
    if (!content) {
      return res.status(400).json({
        status: 'error',
        message: 'Comment content is required.',
      });
    }

    if (content.length > 2000) {
      return res.status(400).json({
        status: 'error',
        message: 'Comment cannot exceed 2000 characters.',
      });
    }

    const { issue } = access;
    const comment = await Comment.create({
      issue: issue._id,
      author: req.user.id,
      content,
    });

    const populated = await Comment.findById(comment._id).populate('author', 'name email role');

    await Promise.all([
      recordActivity({
        projectId: issue.project._id,
        issueId: issue._id,
        actorId: req.user.id,
        action: 'comment_added',
        description: `${req.user.name} added a comment.`,
        metadata: { commentId: comment._id.toString() },
      }),
      notifyUsers({
        recipientIds: [issue.reporter, issue.assignee],
        senderId: req.user.id,
        project: issue.project,
        issueId: issue._id,
        type: 'comment_added',
        message: `${req.user.name} commented on "${issue.title}".`,
      }),
    ]);

    return res.status(201).json({
      status: 'success',
      comment: populated,
    });
  } catch (error) {
    return next(error);
  }
};

export const getIssueComments = async (req, res, next) => {
  try {
    const access = await loadIssueWithAccess(req.params.id, req.user.id);
    if (access.error) {
      return res.status(access.statusCode).json({ status: 'error', message: access.error });
    }

    const comments = await Comment.find({ issue: access.issue._id })
      .populate('author', 'name email role')
      .sort({ createdAt: 1 });

    return res.status(200).json({
      status: 'success',
      count: comments.length,
      comments,
    });
  } catch (error) {
    return next(error);
  }
};
