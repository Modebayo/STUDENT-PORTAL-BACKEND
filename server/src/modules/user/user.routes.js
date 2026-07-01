import { Router } from 'express';
import * as userController from './user.controller.js';
import { authenticate, authorize } from '../../middleware/auth.js';
import { paginate } from '../../middleware/validate.js';

const router = Router();

router.use(authenticate);
router.get('/roles', userController.getRoles);
router.get('/', authorize('super_admin', 'admin'), paginate, userController.list);
router.get('/:id', authorize('super_admin', 'admin'), userController.getById);
router.post('/', authorize('super_admin', 'admin'), userController.create);
router.put('/:id', authorize('super_admin', 'admin'), userController.update);
router.delete('/:id', authorize('super_admin'), userController.remove);

export default router;
