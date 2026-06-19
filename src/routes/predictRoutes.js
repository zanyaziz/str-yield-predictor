import { Router } from 'express';
import { getTop100, scoreLocation } from '../controllers/predictController.js';

const router = Router();

router.get('/top-100', getTop100);
router.get('/score/:location', scoreLocation);

export default router;