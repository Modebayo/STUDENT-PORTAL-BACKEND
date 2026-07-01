import { Router } from 'express';
import * as controller from './attendance.controller.js';
import { authenticate, authorize } from '../../middleware/auth.js';
import { paginate } from '../../middleware/validate.js';

const router = Router();

router.use(authenticate);

const lecturer = authorize('lecturer', 'admin', 'super_admin');

router.post('/mark', lecturer, controller.mark);
router.post('/bulk', lecturer, controller.bulk);
router.get('/course/:courseId', lecturer, controller.getByCourse);
router.get('/student/:studentId', authorize('admin', 'super_admin', 'student', 'lecturer'), controller.getByStudent);
router.get('/stats/:courseId', lecturer, controller.getStats);
router.get('/my', authorize('student'), controller.getMy);
router.put('/:id', lecturer, controller.update);

export default router;
