import { Router } from 'express';
import * as reportController from './report.controller.js';
import { authenticate, authorize } from '../../middleware/auth.js';
import { paginate } from '../../middleware/validate.js';

const router = Router();

router.use(authenticate);

router.get('/dashboard', reportController.getDashboard);
router.get('/dashboard/student', reportController.getMyStudentDashboard);
router.get('/dashboard/lecturer', reportController.getLecturerDashboard);
router.get('/dashboard/admin', authorize('super_admin', 'admin'), reportController.getAdminDashboard);

router.get('/export/students', authorize('super_admin', 'admin'), reportController.exportStudents);
router.get('/export/results/:courseId', authorize('super_admin', 'admin', 'lecturer'), reportController.exportResults);
router.get('/export/payments', authorize('super_admin', 'admin'), reportController.exportPayments);

router.get('/audit-logs', authorize('super_admin', 'admin'), paginate, reportController.getAuditLogs);

export default router;
