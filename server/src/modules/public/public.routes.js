import { Router } from 'express';
import * as publicController from './public.controller.js';

const router = Router();

router.get('/programmes', publicController.getProgrammes);
router.get('/programmes/:id', publicController.getProgrammeById);
router.get('/courses', publicController.getCourses);
router.get('/departments', publicController.getDepartments);
router.get('/announcements', publicController.getAnnouncements);
router.get('/stats', publicController.getStats);
router.post('/contact', publicController.submitContact);

export default router;
