import apiClient from './client';

export const fetchIssueActivities = async (issueId, { page = 1, limit = 10 } = {}) => {
  const { data } = await apiClient.get(`/issues/${issueId}/activities`, {
    params: { page, limit },
  });
  return data;
};

export const fetchProjectActivities = async (projectId, { page = 1, limit = 15 } = {}) => {
  const { data } = await apiClient.get(`/projects/${projectId}/activities`, {
    params: { page, limit },
  });
  return data;
};
