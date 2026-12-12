import apiClient from './client';

export const fetchProjectIssues = async (
  projectId,
  { status = 'all', priority = 'all', assignee = 'all', search = '' } = {}
) => {
  const params = {};
  if (status && status !== 'all') params.status = status;
  if (priority && priority !== 'all') params.priority = priority;
  if (assignee && assignee !== 'all') params.assignee = assignee;
  if (search.trim()) params.search = search.trim();

  const { data } = await apiClient.get(`/projects/${projectId}/issues`, { params });
  return data.issues;
};

export const createIssue = async (projectId, payload) => {
  const { data } = await apiClient.post(`/projects/${projectId}/issues`, payload);
  return data.issue;
};

export const fetchIssueById = async (issueId) => {
  const { data } = await apiClient.get(`/issues/${issueId}`);
  return data.issue;
};

export const updateIssue = async (issueId, payload) => {
  const { data } = await apiClient.put(`/issues/${issueId}`, payload);
  return data.issue;
};

export const deleteIssue = async (issueId) => {
  const { data } = await apiClient.delete(`/issues/${issueId}`);
  return data;
};

export const updateIssueStatus = async (issueId, status) => {
  const { data } = await apiClient.patch(`/issues/${issueId}/status`, { status });
  return data.issue;
};

export const assignIssue = async (issueId, assignee) => {
  const { data } = await apiClient.patch(`/issues/${issueId}/assign`, {
    assignee: assignee || null,
  });
  return data.issue;
};

export const fetchIssueComments = async (issueId) => {
  const { data } = await apiClient.get(`/issues/${issueId}/comments`);
  return data.comments;
};

export const createIssueComment = async (issueId, content) => {
  const { data } = await apiClient.post(`/issues/${issueId}/comments`, { content });
  return data.comment;
};
