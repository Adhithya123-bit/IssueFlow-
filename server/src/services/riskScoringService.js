const TWO_DAYS_MS = 2 * 24 * 60 * 60 * 1000;

export const getRiskCategory = (score) => {
  if (score >= 55) return 'critical';
  if (score >= 35) return 'high';
  if (score >= 15) return 'medium';
  return 'healthy';
};

export const evaluateIssueRisk = (issue, now = new Date()) => {
  let score = 0;
  const reasons = [];

  const dueDate = issue.dueDate ? new Date(issue.dueDate) : null;
  const twoDaysFromNow = new Date(now.getTime() + TWO_DAYS_MS);

  if (dueDate && !Number.isNaN(dueDate.getTime())) {
    if (dueDate < now) {
      score += 40;
      reasons.push('Overdue (+40)');
    } else if (dueDate <= twoDaysFromNow) {
      score += 20;
      reasons.push('Due within 2 days (+20)');
    }
  }

  if (issue.priority === 'critical') {
    score += 30;
    reasons.push('Critical priority (+30)');
  } else if (issue.priority === 'high') {
    score += 15;
    reasons.push('High priority (+15)');
  }

  if (!issue.assignee) {
    score += 15;
    reasons.push('Unassigned (+15)');
  }

  return {
    riskScore: score,
    riskCategory: getRiskCategory(score),
    reasons,
  };
};

export const evaluateWorkloadRisks = (activeIssues, now = new Date()) => {
  const byAssignee = new Map();

  for (const issue of activeIssues) {
    if (!issue.assignee) continue;
    const userId = issue.assignee._id ? issue.assignee._id.toString() : issue.assignee.toString();
    const existing = byAssignee.get(userId) || {
      user: {
        _id: userId,
        name: issue.assignee.name || 'Unknown',
        email: issue.assignee.email || '',
      },
      openCount: 0,
      overdueCount: 0,
      criticalCount: 0,
    };

    existing.openCount += 1;
    if (issue.dueDate && new Date(issue.dueDate) < now) {
      existing.overdueCount += 1;
    }
    if (issue.priority === 'critical') {
      existing.criticalCount += 1;
    }

    byAssignee.set(userId, existing);
  }

  const risks = [];
  for (const entry of byAssignee.values()) {
    const reasons = [];
    if (entry.openCount >= 5) {
      reasons.push(`${entry.openCount} open issues assigned`);
    }
    if (entry.overdueCount >= 2) {
      reasons.push(`${entry.overdueCount} overdue issues`);
    }
    if (entry.criticalCount >= 2) {
      reasons.push(`${entry.criticalCount} critical issues`);
    }

    if (reasons.length > 0) {
      risks.push({
        ...entry,
        reasons,
      });
    }
  }

  return risks.sort((a, b) => b.openCount - a.openCount || b.overdueCount - a.overdueCount);
};
