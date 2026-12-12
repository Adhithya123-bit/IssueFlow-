import apiClient from './client';

export const fetchProjects = async ({ search = '', status = 'all' } = {}) => {
  const params = {};
  if (search.trim()) params.search = search.trim();
  if (status && status !== 'all') params.status = status;

  const { data } = await apiClient.get('/projects', { params });
  return data.projects;
};

export const fetchProjectById = async (projectId) => {
  const { data } = await apiClient.get(`/projects/${projectId}`);
  return data.project;
};

export const createProject = async (payload) => {
  const { data } = await apiClient.post('/projects', payload);
  return data.project;
};

export const updateProject = async (projectId, payload) => {
  const { data } = await apiClient.put(`/projects/${projectId}`, payload);
  return data.project;
};

export const deleteProject = async (projectId) => {
  const { data } = await apiClient.delete(`/projects/${projectId}`);
  return data;
};

export const addProjectMember = async (projectId, email) => {
  const { data } = await apiClient.post(`/projects/${projectId}/members`, { email });
  return data.project;
};

export const removeProjectMember = async (projectId, userId) => {
  const { data } = await apiClient.delete(`/projects/${projectId}/members/${userId}`);
  return data.project;
};

export const fetchProjectWorkload = async (projectId) => {
  const { data } = await apiClient.get(`/projects/${projectId}/workload`);
  return data.workload;
};
