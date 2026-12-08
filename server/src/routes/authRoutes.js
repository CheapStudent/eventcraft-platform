import { Router } from 'express';
import { getMe, login, logout, signup } from '../controllers/authController.js';
import { verifyOrgAuth } from '../middleware/authMiddleware.js';
import { uploadImage } from '../middleware/uploadMiddleware.js';

const router = Router();

router.post('/signup', uploadImage.single('logo'), signup);
router.post('/login', login);
router.post('/logout', logout);
router.get('/me', verifyOrgAuth, getMe);

export default router;
