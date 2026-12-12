import { Router } from 'express';
import {
  getDashboardOverview,
  getMyTasks,
  getRecentActivity,
  getRiskCenter,
} from '../controllers/dashboardController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect);

router.get('/overview', getDashboardOverview);
router.get('/my-tasks', getMyTasks);
router.get('/recent-activity', getRecentActivity);
router.get('/risk-center', getRiskCenter);

export default router;
