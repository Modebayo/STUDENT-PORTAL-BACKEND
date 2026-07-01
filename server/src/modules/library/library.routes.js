import { Router } from 'express';
import * as libraryController from './library.controller.js';
import { authenticate, authorize } from '../../middleware/auth.js';
import { paginate } from '../../middleware/validate.js';

const router = Router();

router.use(authenticate);

router.get('/', paginate, libraryController.list);
router.get('/categories', libraryController.getCategories);
router.get('/:id', libraryController.getById);
router.post('/', authorize('super_admin', 'admin'), libraryController.create);
router.put('/:id', authorize('super_admin', 'admin'), libraryController.update);
router.delete('/:id', authorize('super_admin', 'admin'), libraryController.remove);

export default router;
