import { Router } from 'express';
import { getDashboardSummary } from '../controllers/dashboardController.js';
import { verifyOrgAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.use(verifyOrgAuth);
router.get('/', getDashboardSummary);

export default router;
