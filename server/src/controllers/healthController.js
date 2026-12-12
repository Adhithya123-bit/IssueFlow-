import mongoose from 'mongoose';

export const getHealthStatus = (_req, res) => {
  const dbStateMap = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };

  const dbStatus = dbStateMap[mongoose.connection.readyState] || 'unknown';

  res.status(200).json({
    status: 'ok',
    service: 'IssueFlow API',
    timestamp: new Date().toISOString(),
    database: dbStatus,
  });
};
