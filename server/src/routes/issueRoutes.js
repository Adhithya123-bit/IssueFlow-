import { Router } from 'express';
import {
  assignIssue,
  deleteIssue,
  getIssueById,
  updateIssue,
  updateIssueStatus,
} from '../controllers/issueController.js';
import { createComment, getIssueComments } from '../controllers/commentController.js';
import { getIssueActivities } from '../controllers/activityController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect);

router.get('/:id', getIssueById);
router.put('/:id', updateIssue);
router.delete('/:id', deleteIssue);
router.patch('/:id/status', updateIssueStatus);
router.patch('/:id/assign', assignIssue);

router.post('/:id/comments', createComment);
router.get('/:id/comments', getIssueComments);

router.get('/:id/activities', getIssueActivities);

export default router;
