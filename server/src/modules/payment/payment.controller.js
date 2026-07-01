import { queryOne } from '../../config/database.js';
import { NotFoundError } from '../../middleware/errorHandler.js';
import * as paymentService from './payment.service.js';
import { toCamelCase } from '../../utils/helpers.js';

export async function listFeeTypes(req, res, next) {
  try {
    const result = await paymentService.listFeeTypes(req.pagination);
    result.data = toCamelCase(result.data);
    res.json({ status: 'success', ...result });
  } catch (error) { next(error); }
}

export async function createFeeType(req, res, next) {
  try {
    const feeType = await paymentService.createFeeType(req.body);
    res.status(201).json({ status: 'success', data: toCamelCase(feeType) });
  } catch (error) { next(error); }
}

export async function updateFeeType(req, res, next) {
  try {
    const feeType = await paymentService.updateFeeType(req.params.id, req.body);
    res.json({ status: 'success', data: toCamelCase(feeType) });
  } catch (error) { next(error); }
}

export async function deleteFeeType(req, res, next) {
  try {
    await paymentService.deleteFeeType(req.params.id);
    res.json({ status: 'success', message: 'Fee type deleted successfully' });
  } catch (error) { next(error); }
}

export async function listInvoices(req, res, next) {
  try {
    const options = {};
    if (req.user.role === 'student') {
      const student = await queryOne(
        'SELECT id FROM students WHERE user_id = ?', [req.user.id],
      );
      options.studentId = student ? student.id : undefined;
    } else {
      if (req.query.studentId) options.studentId = req.query.studentId;
    }
    if (req.query.status) options.status = req.query.status;

    const result = await paymentService.listInvoices(req.pagination, options);
    result.data = toCamelCase(result.data);
    res.json({ status: 'success', ...result });
  } catch (error) { next(error); }
}

export async function generateInvoice(req, res, next) {
  try {
    const { studentId } = req.params;
    const { sessionId, semesterId } = req.body;
    const invoice = await paymentService.generateInvoice(studentId, sessionId, semesterId, req.user.id);
    res.status(201).json({ status: 'success', data: toCamelCase(invoice) });
  } catch (error) { next(error); }
}

export async function getInvoiceById(req, res, next) {
  try {
    const invoice = await paymentService.getInvoiceById(req.params.id);
    res.json({ status: 'success', data: toCamelCase(invoice) });
  } catch (error) { next(error); }
}

export async function processPayment(req, res, next) {
  try {
    const { invoiceId, amount, method, reference, notes } = req.body;
    const studentId = req.user.role === 'student'
      ? (await queryOne(
          'SELECT id FROM students WHERE user_id = ?', [req.user.id],
        )).id
      : req.body.studentId;

    const payment = await paymentService.processPayment(invoiceId, studentId, amount, method, reference, notes);
    res.status(201).json({ status: 'success', data: toCamelCase(payment) });
  } catch (error) { next(error); }
}

export async function listPayments(req, res, next) {
  try {
    const options = {};
    if (req.query.studentId) options.studentId = req.query.studentId;
    if (req.query.status) options.status = req.query.status;

    const result = await paymentService.listPayments(req.pagination, options);
    result.data = toCamelCase(result.data);
    res.json({ status: 'success', ...result });
  } catch (error) { next(error); }
}

export async function adminListPayments(req, res, next) {
  try {
    const options = {};
    if (req.query.status) options.status = req.query.status;
    if (req.query.studentId) options.studentId = req.query.studentId;

    const result = await paymentService.adminListPayments(req.pagination, options);
    result.data.payments = toCamelCase(result.data.payments);
    res.json({ status: 'success', ...result });
  } catch (error) { next(error); }
}

export async function adminCreatePayment(req, res, next) {
  try {
    const { studentId, amount, method, referenceNo, notes } = req.body;
    const payment = await paymentService.adminCreatePayment(studentId, amount, method, referenceNo, notes, req.user.id);
    res.status(201).json({ status: 'success', data: toCamelCase(payment) });
  } catch (error) { next(error); }
}

export async function getPaymentById(req, res, next) {
  try {
    const payment = await paymentService.getPaymentById(req.params.id);
    res.json({ status: 'success', data: toCamelCase(payment) });
  } catch (error) { next(error); }
}

export async function verifyPayment(req, res, next) {
  try {
    const payment = await paymentService.verifyPayment(req.params.id, req.user.id);
    res.json({ status: 'success', data: toCamelCase(payment) });
  } catch (error) { next(error); }
}

export async function updatePaymentStatus(req, res, next) {
  try {
    const { status } = req.body;
    const payment = await paymentService.updatePaymentStatus(req.params.id, status, req.user.id);
    res.json({ status: 'success', data: toCamelCase(payment) });
  } catch (error) { next(error); }
}

export async function getMyFees(req, res, next) {
  try {
    const student = await queryOne(
      'SELECT id FROM students WHERE user_id = ?', [req.user.id],
    );
    if (!student) throw new NotFoundError('Student record');
    const summary = await paymentService.getStudentFeeSummary(student.id);
    res.json({ status: 'success', data: toCamelCase(summary) });
  } catch (error) { next(error); }
}

export async function generateReceipt(req, res, next) {
  try {
    const receipt = await paymentService.generateReceipt(req.params.paymentId);
    res.json({ status: 'success', data: toCamelCase(receipt) });
  } catch (error) { next(error); }
}
