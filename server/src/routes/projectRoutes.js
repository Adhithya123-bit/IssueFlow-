import { Router } from 'express';
import {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  deleteProject,
  addProjectMember,
  removeProjectMember,
  getProjectWorkload,
} from '../controllers/projectController.js';
import { createIssue, getProjectIssues } from '../controllers/issueController.js';
import { getProjectActivities } from '../controllers/activityController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect);

router.post('/', createProject);
router.get('/', getProjects);
router.get('/:id', getProjectById);
router.get('/:id/workload', getProjectWorkload);
router.put('/:id', updateProject);
router.delete('/:id', deleteProject);
router.post('/:id/members', addProjectMember);
router.delete('/:id/members/:userId', removeProjectMember);

router.post('/:projectId/issues', createIssue);
router.get('/:projectId/issues', getProjectIssues);
router.get('/:projectId/activities', getProjectActivities);

export default router;
