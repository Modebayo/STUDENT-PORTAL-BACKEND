import { Router } from 'express';
import * as controller from './result.controller.js';
import { authenticate, authorize } from '../../middleware/auth.js';
import { paginate } from '../../middleware/validate.js';

const router = Router();

router.use(authenticate);

const lecturer = authorize('lecturer', 'admin', 'super_admin');
const admin = authorize('admin', 'super_admin');

router.get('/', authorize('admin', 'super_admin', 'lecturer'), paginate, controller.list);
router.get('/:id', authorize('admin', 'super_admin', 'lecturer'), controller.getById);

router.get('/assessments', controller.listAssessments);
router.post('/assessments', lecturer, controller.createAssessment);
router.put('/assessments/:id', lecturer, controller.updateAssessment);
router.delete('/assessments/:id', lecturer, controller.deleteAssessment);

router.post('/scores', lecturer, controller.enterOrUpdateScore);
router.post('/submit', lecturer, controller.submitResults);

router.post('/:id/approve', admin, controller.approveResult);

router.get('/transcript/:studentId', authorize('admin', 'super_admin', 'student'), controller.generateTranscript);
router.get('/slip/:enrollmentId', authorize('admin', 'super_admin', 'student', 'lecturer'), controller.generateResultSlip);
router.get('/grade-definitions', controller.getGradeDefinitions);

export default router;
