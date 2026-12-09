import { Router } from 'express';
import {
  createEvent,
  getEventById,
  updateEvent,
  updateEventStatus,
  updateEventTickets,
  updateFormSchemaHandler,
  updateLandingConfig,
} from '../controllers/eventController.js';
import { verifyEventOwnership, verifyOrgAuth } from '../middleware/authMiddleware.js';
import { uploadImage } from '../middleware/uploadMiddleware.js';

const router = Router();

const eventMediaUpload = uploadImage.fields([
  { name: 'banner', maxCount: 1 },
  { name: 'logo', maxCount: 1 },
]);

router.use(verifyOrgAuth);

router.post('/', eventMediaUpload, createEvent);
router.get('/:id', verifyEventOwnership, getEventById);
router.patch('/:id', verifyEventOwnership, eventMediaUpload, updateEvent);
router.put('/:id/tickets', verifyEventOwnership, updateEventTickets);
router.patch('/:id/landing', verifyEventOwnership, updateLandingConfig);
router.patch('/:id/form', verifyEventOwnership, updateFormSchemaHandler);
router.patch('/:id/status', verifyEventOwnership, updateEventStatus);

export default router;
