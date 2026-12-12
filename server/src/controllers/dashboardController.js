import Project from '../models/Project.js';
import Issue from '../models/Issue.js';
import Activity from '../models/Activity.js';
import {
  evaluateIssueRisk,
  evaluateWorkloadRisks,
} from '../services/riskScoringService.js';

const getAccessibleProjectsMeta = async (userId) => {
  const projects = await Project.find({
    $or: [{ owner: userId }, { members: userId }],
  }).select('_id status');

  const projectIds = projects.map((p) => p._id);
  const totalProjects = projects.length;
  const activeProjects = projects.filter((p) => p.status === 'active').length;

  return { projectIds, totalProjects, activeProjects };
};

export const getDashboardOverview = async (req, res, next) => {
  try {
    const { projectIds, totalProjects, activeProjects } = await getAccessibleProjectsMeta(
      req.user.id
    );

    const statusDistribution = {
      todo: 0,
      in_progress: 0,
      in_review: 0,
      done: 0,
    };

    const priorityDistribution = {
      low: 0,
      medium: 0,
      high: 0,
      critical: 0,
    };

    let totalIssues = 0;
    let openIssues = 0;
    let completedIssues = 0;
    let overdueIssues = 0;

    if (projectIds.length > 0) {
      const now = new Date();
      const [aggResult] = await Issue.aggregate([
        { $match: { project: { $in: projectIds } } },
        {
          $facet: {
            totals: [
              {
                $group: {
                  _id: null,
                  totalIssues: { $sum: 1 },
                  completedIssues: {
                    $sum: { $cond: [{ $eq: ['$status', 'done'] }, 1, 0] },
                  },
                  openIssues: {
                    $sum: { $cond: [{ $ne: ['$status', 'done'] }, 1, 0] },
                  },
                  overdueIssues: {
                    $sum: {
                      $cond: [
                        {
                          $and: [
                            { $ne: ['$status', 'done'] },
                            { $ne: ['$dueDate', null] },
                            { $lt: ['$dueDate', now] },
                          ],
                        },
                        1,
                        0,
                      ],
                    },
                  },
                },
              },
            ],
            byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
            byPriority: [{ $group: { _id: '$priority', count: { $sum: 1 } } }],
          },
        },
      ]);

      if (aggResult?.totals?.[0]) {
        const t = aggResult.totals[0];
        totalIssues = t.totalIssues || 0;
        openIssues = t.openIssues || 0;
        completedIssues = t.completedIssues || 0;
        overdueIssues = t.overdueIssues || 0;
      }

      for (const item of aggResult?.byStatus || []) {
        if (Object.hasOwn(statusDistribution, item._id)) {
          statusDistribution[item._id] = item.count;
        }
      }

      for (const item of aggResult?.byPriority || []) {
        if (Object.hasOwn(priorityDistribution, item._id)) {
          priorityDistribution[item._id] = item.count;
        }
      }
    }

    return res.status(200).json({
      status: 'success',
      summary: {
        totalProjects,
        activeProjects,
        totalIssues,
        openIssues,
        completedIssues,
        overdueIssues,
      },
      statusDistribution,
      priorityDistribution,
    });
  } catch (error) {
    return next(error);
  }
};

export const getMyTasks = async (req, res, next) => {
  try {
    const { projectIds } = await getAccessibleProjectsMeta(req.user.id);
    if (projectIds.length === 0) {
      return res.status(200).json({ status: 'success', tasks: [] });
    }

    const tasks = await Issue.find({
      project: { $in: projectIds },
      assignee: req.user.id,
    })
      .populate('project', 'name')
      .populate('reporter', 'name')
      .sort({ updatedAt: -1 })
      .limit(20);

    return res.status(200).json({
      status: 'success',
      tasks,
    });
  } catch (error) {
    return next(error);
  }
};

export const getRecentActivity = async (req, res, next) => {
  try {
    const { projectIds } = await getAccessibleProjectsMeta(req.user.id);
    if (projectIds.length === 0) {
      return res.status(200).json({ status: 'success', activities: [] });
    }

    const activities = await Activity.find({ project: { $in: projectIds } })
      .populate('actor', 'name email')
      .populate('project', 'name')
      .populate('issue', 'title')
      .sort({ createdAt: -1 })
      .limit(15);

    return res.status(200).json({
      status: 'success',
      activities,
    });
  } catch (error) {
    return next(error);
  }
};

export const getRiskCenter = async (req, res, next) => {
  try {
    const { projectIds } = await getAccessibleProjectsMeta(req.user.id);

    const emptyResponse = {
      status: 'success',
      summary: {
        totalActiveIssues: 0,
        flaggedCount: 0,
        healthyCount: 0,
        overdueCount: 0,
        dueSoonCount: 0,
        unassignedCount: 0,
        criticalRiskCount: 0,
        highRiskCount: 0,
        mediumRiskCount: 0,
      },
      riskDistribution: {
        critical: 0,
        high: 0,
        medium: 0,
        healthy: 0,
      },
      flaggedIssues: [],
      workloadRisks: [],
    };

    if (projectIds.length === 0) {
      return res.status(200).json(emptyResponse);
    }

    // Completed issues (status: 'done') are excluded from active risk calculations.
    const activeIssues = await Issue.find({
      project: { $in: projectIds },
      status: { $ne: 'done' },
    })
      .populate('project', 'name')
      .populate('assignee', 'name email')
      .lean();

    const now = new Date();
    const twoDaysFromNow = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000);

    const riskDistribution = { critical: 0, high: 0, medium: 0, healthy: 0 };
    let overdueCount = 0;
    let dueSoonCount = 0;
    let unassignedCount = 0;
    const flaggedIssues = [];

    for (const issue of activeIssues) {
      const { riskScore, riskCategory, reasons } = evaluateIssueRisk(issue, now);
      riskDistribution[riskCategory] += 1;

      if (issue.dueDate) {
        const due = new Date(issue.dueDate);
        if (due < now) overdueCount += 1;
        else if (due <= twoDaysFromNow) dueSoonCount += 1;
      }
      if (!issue.assignee) unassignedCount += 1;

      if (riskScore > 0) {
        flaggedIssues.push({
          _id: issue._id,
          title: issue.title,
          project: issue.project,
          assignee: issue.assignee || null,
          priority: issue.priority,
          status: issue.status,
          dueDate: issue.dueDate,
          riskScore,
          riskCategory,
          reasons,
        });
      }
    }

    flaggedIssues.sort((a, b) => {
      if (b.riskScore !== a.riskScore) return b.riskScore - a.riskScore;
      const aDue = a.dueDate ? new Date(a.dueDate).getTime() : Number.MAX_SAFE_INTEGER;
      const bDue = b.dueDate ? new Date(b.dueDate).getTime() : Number.MAX_SAFE_INTEGER;
      return aDue - bDue;
    });

    const workloadRisks = evaluateWorkloadRisks(activeIssues, now);

    return res.status(200).json({
      status: 'success',
      summary: {
        totalActiveIssues: activeIssues.length,
        flaggedCount: flaggedIssues.length,
        healthyCount: riskDistribution.healthy,
        overdueCount,
        dueSoonCount,
        unassignedCount,
        criticalRiskCount: riskDistribution.critical,
        highRiskCount: riskDistribution.high,
        mediumRiskCount: riskDistribution.medium,
      },
      riskDistribution,
      flaggedIssues,
      workloadRisks,
    });
  } catch (error) {
    return next(error);
  }
};
