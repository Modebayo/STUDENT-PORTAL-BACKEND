import { Router } from 'express';
import * as controller from './payment.controller.js';
import { authenticate, authorize } from '../../middleware/auth.js';
import { paginate } from '../../middleware/validate.js';

const router = Router();

router.use(authenticate);

const admin = authorize('admin', 'super_admin');
const adminOrStudent = authorize('admin', 'super_admin', 'student');

router.get('/fee-types', paginate, controller.listFeeTypes);
router.post('/fee-types', admin, controller.createFeeType);
router.put('/fee-types/:id', admin, controller.updateFeeType);
router.delete('/fee-types/:id', admin, controller.deleteFeeType);

router.get('/invoices', adminOrStudent, paginate, controller.listInvoices);
router.post('/invoices/generate/:studentId', admin, controller.generateInvoice);
router.get('/invoices/:id', adminOrStudent, controller.getInvoiceById);

router.post('/pay', adminOrStudent, controller.processPayment);

router.get('/payments', admin, paginate, controller.listPayments);
router.get('/payments/:id', admin, controller.getPaymentById);
router.post('/payments/:id/verify', admin, controller.verifyPayment);
router.put('/payments/:id/status', admin, controller.updatePaymentStatus);

router.get('/admin', admin, paginate, controller.adminListPayments);
router.post('/admin/create', admin, controller.adminCreatePayment);

router.get('/my-fees', authorize('student'), controller.getMyFees);
router.get('/receipt/:paymentId', authorize('student', 'admin', 'super_admin'), controller.generateReceipt);

export default router;
