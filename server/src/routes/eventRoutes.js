import { Router } from 'express';
import {
  createEvent,
  deleteEvent,
  getEventById,
  updateEvent,
  updateEventStatus,
  updateEventTickets,
  updateFormSchemaHandler,
  updateLandingConfig,
} from '../controllers/eventController.js';
import {
  exportEventRegistrationsCSV,
  getEventManagementStats,
  getEventRegistrations,
} from '../controllers/manageController.js';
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
router.delete('/:id', verifyEventOwnership, deleteEvent);
router.put('/:id/tickets', verifyEventOwnership, updateEventTickets);
router.patch('/:id/landing', verifyEventOwnership, updateLandingConfig);
router.patch('/:id/form', verifyEventOwnership, updateFormSchemaHandler);
router.patch('/:id/status', verifyEventOwnership, updateEventStatus);

router.get('/:id/manage', verifyEventOwnership, getEventManagementStats);
router.get('/:id/registrations', verifyEventOwnership, getEventRegistrations);
router.get('/:id/registrations/export', verifyEventOwnership, exportEventRegistrationsCSV);

export default router;
