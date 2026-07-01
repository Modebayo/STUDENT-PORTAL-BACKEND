import { Router } from 'express';
import * as studentController from './student.controller.js';
import { authenticate, authorize } from '../../middleware/auth.js';
import { paginate } from '../../middleware/validate.js';

const router = Router();

router.use(authenticate);

router.get('/profile', studentController.getProfile);
router.post('/complete-profile', studentController.completeProfile);
router.get('/me/courses', studentController.getMyCourses);
router.get('/me/timetable', studentController.getTimetable);
router.get('/me/payments', studentController.getPayments);

router.get('/', authorize('super_admin', 'admin'), paginate, studentController.list);
router.get('/:id', authorize('super_admin', 'admin'), studentController.getById);
router.post('/', authorize('super_admin', 'admin'), studentController.create);
router.put('/:id', authorize('super_admin', 'admin'), studentController.update);
router.get('/:id/courses', authorize('super_admin', 'admin'), studentController.getCourses);

export default router;
