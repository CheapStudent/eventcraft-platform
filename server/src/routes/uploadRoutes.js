import { Router } from 'express';
import { verifyOrgAuth } from '../middleware/authMiddleware.js';
import { toPublicUploadPath, uploadImage } from '../middleware/uploadMiddleware.js';

const router = Router();

router.use(verifyOrgAuth);

router.post('/image', uploadImage.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'Please select an image file to upload.' });
  }
  return res.status(201).json({
    url: toPublicUploadPath(req.file.filename),
  });
});

export default router;
