import { Router } from 'express';
import {
  adminLogin,
  adminLogout,
  getAdminMe,
  getPlatformOverview,
  takedownEvent,
  toggleOrganizationActive,
} from '../controllers/adminController.js';
import { verifyAdminAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/login', adminLogin);
router.post('/logout', adminLogout);

router.use(verifyAdminAuth);
router.get('/me', getAdminMe);
router.get('/overview', getPlatformOverview);
router.patch('/orgs/:id/toggle', toggleOrganizationActive);
router.patch('/events/:id/takedown', takedownEvent);

export default router;
