import { Router } from 'express';
import {
  getPublicEventBySlug,
  registerForPublicEvent,
} from '../controllers/publicController.js';

const router = Router();

router.get('/events/:slug', getPublicEventBySlug);
router.post('/events/:slug/register', registerForPublicEvent);

export default router;
