import Activity from '../models/Activity.js';
import Notification from '../models/Notification.js';
import { getIdString, isProjectAccessible } from '../utils/projectAccess.js';

export const STATUS_LABELS = {
  todo: 'To Do',
  in_progress: 'In Progress',
  in_review: 'In Review',
  done: 'Done',
};

export const PRIORITY_LABELS = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  critical: 'Critical',
};

export const recordActivity = async ({
  projectId,
  issueId = null,
  actorId,
  action,
  description,
  metadata = {},
}) => {
  return Activity.create({
    project: projectId,
    issue: issueId,
    actor: actorId,
    action,
    description,
    metadata,
  });
};

export const notifyUsers = async ({
  recipientIds = [],
  senderId,
  project,
  issueId,
  type,
  message,
}) => {
  const senderStr = getIdString(senderId);
  const uniqueRecipients = new Set();

  for (const id of recipientIds) {
    const idStr = getIdString(id);
    if (!idStr) continue;
    if (idStr === senderStr) continue; // Never notify users of their own actions.
    if (project && !isProjectAccessible(project, idStr)) continue; // Only notify project members/owner.
    uniqueRecipients.add(idStr);
  }

  if (uniqueRecipients.size === 0) return [];

  const docs = Array.from(uniqueRecipients).map((recipientId) => ({
    recipient: recipientId,
    sender: senderStr,
    project: getIdString(project?._id || project),
    issue: getIdString(issueId),
    type,
    message,
  }));

  return Notification.insertMany(docs);
};

export const cleanupDeletedIssueRecords = async ({
  projectId,
  issueId,
  issueTitle,
  actorId,
  actorName,
}) => {
  await Promise.all([
    Notification.deleteMany({ issue: issueId }),
    Activity.deleteMany({ issue: issueId }),
  ]);

  await recordActivity({
    projectId,
    issueId: null,
    actorId,
    action: 'issue_deleted',
    description: `${actorName} deleted issue "${issueTitle}".`,
    metadata: {
      deletedIssueId: getIdString(issueId),
      issueTitle,
    },
  });
};
