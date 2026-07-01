import { Router } from 'express';
import * as communicationController from './communication.controller.js';
import { authenticate, authorize } from '../../middleware/auth.js';
import { paginate } from '../../middleware/validate.js';

const router = Router();

router.use(authenticate);

router.get('/notifications/unread-count', communicationController.getUnreadCount);
router.get('/notifications', paginate, communicationController.getNotifications);
router.put('/notifications/read-all', communicationController.markAllNotificationsRead);
router.put('/notifications/:id/read', communicationController.markNotificationRead);
router.delete('/notifications/:id', communicationController.deleteNotification);

router.get('/announcements', paginate, communicationController.listAnnouncements);
router.get('/announcements/:id', communicationController.getAnnouncementById);
router.post('/announcements', authorize('super_admin', 'admin'), communicationController.createAnnouncement);
router.put('/announcements/:id', authorize('super_admin', 'admin'), communicationController.updateAnnouncement);
router.delete('/announcements/:id', authorize('super_admin', 'admin'), communicationController.deleteAnnouncement);

export default router;
