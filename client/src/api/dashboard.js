import apiClient from './client';

export const fetchDashboardOverview = async () => {
  const { data } = await apiClient.get('/dashboard/overview');
  return data;
};

export const fetchMyTasks = async () => {
  const { data } = await apiClient.get('/dashboard/my-tasks');
  return data.tasks;
};

export const fetchRecentActivity = async () => {
  const { data } = await apiClient.get('/dashboard/recent-activity');
  return data.activities;
};

export const fetchRiskCenter = async () => {
  const { data } = await apiClient.get('/dashboard/risk-center');
  return data;
};
