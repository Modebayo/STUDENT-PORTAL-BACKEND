import { Router } from 'express';
import * as academicController from './academic.controller.js';
import { authenticate, authorize } from '../../middleware/auth.js';
import { paginate } from '../../middleware/validate.js';
import { uploadDocument } from '../../middleware/upload.js';

const router = Router();

router.use(authenticate);

const adminWrite = authorize('super_admin', 'admin');

router.get('/sessions', paginate, academicController.listSessions);
router.get('/sessions/:id', academicController.getSessionById);
router.post('/sessions', adminWrite, academicController.createSession);
router.put('/sessions/:id', adminWrite, academicController.updateSession);
router.delete('/sessions/:id', adminWrite, academicController.deleteSession);
router.put('/sessions/:id/set-current', adminWrite, academicController.setCurrentSession);

router.get('/semesters', paginate, academicController.listSemesters);
router.get('/semesters/:id', academicController.getSemesterById);
router.post('/semesters', adminWrite, academicController.createSemester);
router.put('/semesters/:id', adminWrite, academicController.updateSemester);
router.delete('/semesters/:id', adminWrite, academicController.deleteSemester);
router.put('/semesters/:id/set-current', adminWrite, academicController.setCurrentSemester);

router.get('/levels', academicController.listLevels);

router.get('/departments', paginate, academicController.listDepartments);
router.get('/departments/:id', academicController.getDepartmentById);
router.post('/departments', adminWrite, academicController.createDepartment);
router.put('/departments/:id', adminWrite, academicController.updateDepartment);
router.delete('/departments/:id', adminWrite, academicController.deleteDepartment);

router.get('/programmes', paginate, academicController.listProgrammes);
router.get('/programmes/:id', academicController.getProgrammeById);
router.post('/programmes', adminWrite, academicController.createProgramme);
router.put('/programmes/:id', adminWrite, academicController.updateProgramme);
router.delete('/programmes/:id', adminWrite, academicController.deleteProgramme);

router.get('/courses', paginate, academicController.listCourses);
router.get('/courses/:id', academicController.getCourseById);
router.post('/courses', adminWrite, academicController.createCourse);
router.put('/courses/:id', adminWrite, academicController.updateCourse);
router.delete('/courses/:id', adminWrite, academicController.deleteCourse);

router.get('/venues', paginate, academicController.listVenues);
router.post('/venues', adminWrite, academicController.createVenue);
router.put('/venues/:id', adminWrite, academicController.updateVenue);
router.delete('/venues/:id', adminWrite, academicController.deleteVenue);

router.get('/timetable', academicController.listTimetableEntries);
router.post('/timetable', adminWrite, academicController.createTimetableEntry);
router.put('/timetable/:id', adminWrite, academicController.updateTimetableEntry);
router.delete('/timetable/:id', adminWrite, academicController.deleteTimetableEntry);

router.get('/enrollments', paginate, academicController.listEnrollments);
router.post('/enrollments', academicController.createEnrollment);
router.put('/enrollments/:id/approve', adminWrite, academicController.approveEnrollment);
router.delete('/enrollments/:id', adminWrite, academicController.dropEnrollment);

router.get('/courses/:courseId/materials', academicController.listCourseMaterials);
router.post('/courses/:courseId/materials', uploadDocument, academicController.createCourseMaterial);
router.delete('/materials/:id', adminWrite, academicController.deleteCourseMaterial);

export default router;