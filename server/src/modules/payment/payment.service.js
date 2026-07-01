import { query, queryOne, transaction } from '../../config/database.js';
import { NotFoundError, ConflictError, ValidationError } from '../../middleware/errorHandler.js';
import { paginatedResponse, generateInvoiceNo, generateReceiptNo } from '../../utils/helpers.js';

export async function listFeeTypes(pagination) {
  const page = Math.max(1, parseInt(pagination.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(pagination.limit, 10) || 20));
  const offset = (page - 1) * limit;

  const countResult = await query('SELECT COUNT(*) as total FROM fee_types');
  const total = countResult[0].total;

  const rows = await query(
    `SELECT * FROM fee_types ORDER BY created_at DESC LIMIT ? OFFSET ?`,
    [limit, offset],
  );

  return paginatedResponse(rows, total, page, limit);
}

export async function createFeeType(data) {
  const existing = await queryOne('SELECT id FROM fee_types WHERE name = ?', [data.name]);
  if (existing) throw new ConflictError('Fee type with this name already exists');

  const result = await query(
    `INSERT INTO fee_types (name, description, amount, is_mandatory) VALUES (?, ?, ?, ?)`,
    [data.name, data.description || null, data.amount, data.isMandatory !== undefined ? data.isMandatory : true],
  );

  return queryOne('SELECT * FROM fee_types WHERE id = ?', [result.insertId]);
}

export async function updateFeeType(id, data) {
  const feeType = await queryOne('SELECT id FROM fee_types WHERE id = ?', [id]);
  if (!feeType) throw new NotFoundError('Fee type');

  if (data.name) {
    const existing = await queryOne('SELECT id FROM fee_types WHERE name = ? AND id != ?', [data.name, id]);
    if (existing) throw new ConflictError('Fee type name already in use');
  }

  const fields = [];
  const values = [];

  if (data.name !== undefined) { fields.push('name = ?'); values.push(data.name); }
  if (data.description !== undefined) { fields.push('description = ?'); values.push(data.description); }
  if (data.amount !== undefined) { fields.push('amount = ?'); values.push(data.amount); }
  if (data.isMandatory !== undefined) { fields.push('is_mandatory = ?'); values.push(data.isMandatory); }

  if (fields.length > 0) {
    values.push(id);
    await query(`UPDATE fee_types SET ${fields.join(', ')} WHERE id = ?`, values);
  }

  return queryOne('SELECT * FROM fee_types WHERE id = ?', [id]);
}

export async function deleteFeeType(id) {
  const feeType = await queryOne('SELECT id FROM fee_types WHERE id = ?', [id]);
  if (!feeType) throw new NotFoundError('Fee type');

  const inUse = await queryOne('SELECT id FROM invoice_items WHERE fee_type_id = ? LIMIT 1', [id]);
  if (inUse) throw new ConflictError('Cannot delete fee type that is already in use on invoices');

  await query('DELETE FROM fee_types WHERE id = ?', [id]);
}

export async function generateInvoice(studentId, sessionId, semesterId, issuedBy) {
  const student = await queryOne(
    `SELECT s.id, s.matric_no, CONCAT(u.first_name, ' ', u.last_name) as student_name,
            p.name as programme_name
     FROM students s
     JOIN users u ON s.user_id = u.id
     JOIN programmes p ON s.programme_id = p.id
     WHERE s.id = ?`,
    [studentId],
  );
  if (!student) throw new NotFoundError('Student');

  const session = await queryOne('SELECT id, name FROM sessions WHERE id = ?', [sessionId]);
  if (!session) throw new NotFoundError('Academic session');

  const semester = await queryOne('SELECT id, name FROM semesters WHERE id = ?', [semesterId]);
  if (!semester) throw new NotFoundError('Semester');

  return transaction(async (conn) => {
    const feeTypes = await conn.execute(
      'SELECT id, name, amount FROM fee_types WHERE is_mandatory = TRUE',
    );

    if (feeTypes[0].length === 0) {
      throw new ValidationError('No fee types configured to generate invoice');
    }

    const invoiceNo = generateInvoiceNo();
    let totalAmount = 0;
    const items = [];

    for (const ft of feeTypes[0]) {
      totalAmount += parseFloat(ft.amount);
      items.push({ feeTypeId: ft.id, amount: parseFloat(ft.amount) });
    }

    const [invoiceResult] = await conn.execute(
      `INSERT INTO fee_invoices (invoice_no, student_id, session_id, semester_id, total_amount, paid_amount, balance, status, issued_by)
       VALUES (?, ?, ?, ?, ?, 0, ?, 'pending', ?)`,
      [invoiceNo, studentId, sessionId, semesterId, totalAmount, totalAmount, issuedBy],
    );

    const invoiceId = invoiceResult.insertId;

    for (const item of items) {
      await conn.execute(
        'INSERT INTO invoice_items (invoice_id, fee_type_id, amount) VALUES (?, ?, ?)',
        [invoiceId, item.feeTypeId, item.amount],
      );
    }

    return getInvoiceById(invoiceId);
  });
}

export async function listInvoices(pagination, { studentId, status } = {}) {
  const page = Math.max(1, parseInt(pagination.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(pagination.limit, 10) || 20));
  const offset = (page - 1) * limit;

  let where = '';
  const params = [];

  if (studentId) { where += ' AND fi.student_id = ?'; params.push(studentId); }
  if (status) { where += ' AND fi.status = ?'; params.push(status); }

  const countResult = await query(
    `SELECT COUNT(*) as total FROM fee_invoices fi WHERE 1=1${where}`,
    params,
  );
  const total = countResult[0].total;

  const rows = await query(
    `SELECT fi.*, CONCAT(u.first_name, ' ', u.last_name) as student_name,
            s.matric_no, a.name as session_name, sem.name as semester_name,
            CONCAT(iss.first_name, ' ', iss.last_name) as issued_by_name
     FROM fee_invoices fi
     JOIN students s ON fi.student_id = s.id
     JOIN users u ON s.user_id = u.id
     JOIN sessions a ON fi.session_id = a.id
     JOIN semesters sem ON fi.semester_id = sem.id
     LEFT JOIN users iss ON fi.issued_by = iss.id
     WHERE 1=1${where}
     ORDER BY fi.created_at DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  );

  return paginatedResponse(rows, total, page, limit);
}

export async function getInvoiceById(id) {
  const invoice = await queryOne(
    `SELECT fi.*, CONCAT(u.first_name, ' ', u.last_name) as student_name,
            s.matric_no, s.id as student_id,
            a.name as session_name, sem.name as semester_name,
            CONCAT(iss.first_name, ' ', iss.last_name) as issued_by_name
     FROM fee_invoices fi
     JOIN students s ON fi.student_id = s.id
     JOIN users u ON s.user_id = u.id
     JOIN sessions a ON fi.session_id = a.id
     JOIN semesters sem ON fi.semester_id = sem.id
     LEFT JOIN users iss ON fi.issued_by = iss.id
     WHERE fi.id = ?`,
    [id],
  );
  if (!invoice) throw new NotFoundError('Invoice');

  const items = await query(
    `SELECT ii.*, ft.name as fee_type_name, ft.description as fee_type_description
     FROM invoice_items ii
     JOIN fee_types ft ON ii.fee_type_id = ft.id
     WHERE ii.invoice_id = ?`,
    [id],
  );

  const payments = await query(
    `SELECT p.*, CONCAT(vu.first_name, ' ', vu.last_name) as verified_by_name
     FROM payments p
     LEFT JOIN users vu ON p.verified_by = vu.id
     WHERE p.invoice_id = ?
     ORDER BY p.created_at DESC`,
    [id],
  );

  return { ...invoice, items, payments };
}

export async function processPayment(invoiceId, studentId, amount, method, reference, notes) {
  const invoice = await queryOne('SELECT * FROM fee_invoices WHERE id = ?', [invoiceId]);
  if (!invoice) throw new NotFoundError('Invoice');

  if (invoice.student_id !== parseInt(studentId, 10)) {
    throw new ValidationError('Invoice does not belong to this student');
  }

  if (invoice.status === 'paid') {
    throw new ValidationError('Invoice is already fully paid');
  }

  if (parseFloat(amount) <= 0) {
    throw new ValidationError('Payment amount must be greater than zero');
  }

  const validMethods = ['cash', 'bank_transfer', 'card', 'cheque', 'pos', 'online'];
  if (!validMethods.includes(method)) {
    throw new ValidationError('Invalid payment method');
  }

  return transaction(async (conn) => {
    if (reference) {
      const [existingRef] = await conn.execute(
        'SELECT id FROM payments WHERE reference_no = ?',
        [reference],
      );
      if (existingRef.length > 0) {
        throw new ConflictError('Payment reference number already exists');
      }
    }

    const receiptNo = generateReceiptNo();
    const paidAmount = parseFloat(amount);
    const currentPaid = parseFloat(invoice.paid_amount);
    const newPaid = currentPaid + paidAmount;
    const balance = parseFloat(invoice.total_amount) - newPaid;

    const [paymentResult] = await conn.execute(
      `INSERT INTO payments (invoice_id, student_id, amount, payment_method, reference_no, receipt_no, payment_date, notes, status)
       VALUES (?, ?, ?, ?, ?, ?, CURDATE(), ?, 'pending')`,
      [invoiceId, studentId, paidAmount, method, reference || null, receiptNo, notes || null],
    );

    const invoiceStatus = balance <= 0 ? 'paid' : 'partial';

    await conn.execute(
      `UPDATE fee_invoices SET paid_amount = ?, balance = ?, status = ? WHERE id = ?`,
      [newPaid, balance, invoiceStatus, invoiceId],
    );

    return queryOne(
      `SELECT p.*, fi.invoice_no, fi.total_amount, fi.balance as invoice_balance,
              fi.status as invoice_status
       FROM payments p
       JOIN fee_invoices fi ON p.invoice_id = fi.id
       WHERE p.id = ?`,
      [paymentResult.insertId],
    );
  });
}

export async function verifyPayment(paymentId, verifiedBy) {
  const payment = await queryOne('SELECT * FROM payments WHERE id = ?', [paymentId]);
  if (!payment) throw new NotFoundError('Payment');

  if (payment.verified_by) {
    throw new ValidationError('Payment has already been verified');
  }

  await query(
    `UPDATE payments SET verified_by = ?, verified_at = NOW(), status = 'verified' WHERE id = ?`,
    [verifiedBy, paymentId],
  );

  return queryOne(
    `SELECT p.*, CONCAT(vu.first_name, ' ', vu.last_name) as verified_by_name,
            fi.invoice_no, fi.total_amount
     FROM payments p
     JOIN fee_invoices fi ON p.invoice_id = fi.id
     LEFT JOIN users vu ON p.verified_by = vu.id
     WHERE p.id = ?`,
    [paymentId],
  );
}

export async function updatePaymentStatus(paymentId, status, updatedBy) {
  const payment = await queryOne('SELECT * FROM payments WHERE id = ?', [paymentId]);
  if (!payment) throw new NotFoundError('Payment');

  if (!['verified', 'failed'].includes(status)) {
    throw new ValidationError('Status must be "verified" or "failed"');
  }

  if (payment.status !== 'pending') {
    throw new ValidationError('Can only update status of pending payments');
  }

  if (status === 'verified') {
    await query(
      `UPDATE payments SET verified_by = ?, verified_at = NOW(), status = 'verified' WHERE id = ?`,
      [updatedBy, paymentId],
    );
  } else {
    await query(
      `UPDATE payments SET status = 'failed', notes = CONCAT(COALESCE(notes, ''), ' | Rejected by user #', ?) WHERE id = ?`,
      [updatedBy, paymentId],
    );
  }

  return queryOne(
    `SELECT p.*, CONCAT(vu.first_name, ' ', vu.last_name) as verified_by_name,
            fi.invoice_no, fi.total_amount
     FROM payments p
     JOIN fee_invoices fi ON p.invoice_id = fi.id
     LEFT JOIN users vu ON p.verified_by = vu.id
     WHERE p.id = ?`,
    [paymentId],
  );
}

export async function listPayments(pagination, { studentId, status } = {}) {
  const page = Math.max(1, parseInt(pagination.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(pagination.limit, 10) || 20));
  const offset = (page - 1) * limit;

  let where = '';
  const params = [];

  if (studentId) { where += ' AND p.student_id = ?'; params.push(studentId); }
  if (status) { where += ' AND p.status = ?'; params.push(status); }

  const countResult = await query(
    `SELECT COUNT(*) as total FROM payments p WHERE 1=1${where}`,
    params,
  );
  const total = countResult[0].total;

  const rows = await query(
    `SELECT p.*, fi.invoice_no, fi.total_amount as invoice_total,
            CONCAT(u.first_name, ' ', u.last_name) as student_name,
            s.matric_no,
            CONCAT(vu.first_name, ' ', vu.last_name) as verified_by_name
     FROM payments p
     JOIN fee_invoices fi ON p.invoice_id = fi.id
     JOIN students s ON p.student_id = s.id
     JOIN users u ON s.user_id = u.id
     LEFT JOIN users vu ON p.verified_by = vu.id
     WHERE 1=1${where}
     ORDER BY p.created_at DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  );

  return paginatedResponse(rows, total, page, limit);
}

export async function adminListPayments(pagination, options = {}) {
  const page = Math.max(1, parseInt(pagination.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(pagination.limit, 10) || 200));
  const offset = (page - 1) * limit;

  let where = '';
  const params = [];

  if (options.studentId) { where += ' AND p.student_id = ?'; params.push(options.studentId); }
  if (options.status) { where += ' AND p.status = ?'; params.push(options.status); }

  const countResult = await query(
    `SELECT COUNT(*) as total FROM payments p WHERE 1=1${where}`,
    params,
  );
  const total = countResult[0].total;

  const rows = await query(
    `SELECT p.*, fi.invoice_no, fi.total_amount as invoice_total,
            CONCAT(u.first_name, ' ', u.last_name) as student_name,
            s.matric_no,
            CONCAT(vu.first_name, ' ', vu.last_name) as verified_by_name
     FROM payments p
     JOIN fee_invoices fi ON p.invoice_id = fi.id
     JOIN students s ON p.student_id = s.id
     JOIN users u ON s.user_id = u.id
     LEFT JOIN users vu ON p.verified_by = vu.id
     WHERE 1=1${where}
     ORDER BY p.created_at DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  );

  const statsResult = await queryOne(
    `SELECT
       COALESCE(SUM(CASE WHEN p.status = 'verified' THEN p.amount ELSE 0 END), 0) as total_revenue,
       COUNT(*) as total_payments,
       SUM(CASE WHEN p.status = 'pending' THEN 1 ELSE 0 END) as pending_count,
       SUM(CASE WHEN p.status = 'verified' THEN 1 ELSE 0 END) as verified_count,
       SUM(CASE WHEN p.status = 'failed' THEN 1 ELSE 0 END) as failed_count
     FROM payments p WHERE 1=1${where}`,
    params,
  );

  return paginatedResponse(
    {
      stats: {
        totalRevenue: parseFloat(statsResult.total_revenue),
        totalPayments: parseInt(statsResult.total_payments, 10),
        pendingCount: parseInt(statsResult.pending_count, 10),
        verifiedCount: parseInt(statsResult.verified_count, 10),
        failedCount: parseInt(statsResult.failed_count, 10),
      },
      payments: rows,
    },
    total,
    page,
    limit,
  );
}

export async function adminCreatePayment(studentId, amount, method, referenceNo, notes, createdBy) {
  const student = await queryOne('SELECT id FROM students WHERE id = ?', [studentId]);
  if (!student) throw new NotFoundError('Student');

  const validMethods = ['cash', 'bank_transfer', 'card', 'cheque', 'pos', 'online'];
  if (!validMethods.includes(method)) {
    throw new ValidationError('Invalid payment method');
  }

  if (parseFloat(amount) <= 0) {
    throw new ValidationError('Amount must be greater than zero');
  }

  return transaction(async (conn) => {
    if (referenceNo) {
      const [existingRef] = await conn.execute(
        'SELECT id FROM payments WHERE reference_no = ?',
        [referenceNo],
      );
      if (existingRef.length > 0) {
        throw new ConflictError('Payment reference number already exists');
      }
    }

    const receiptNo = generateReceiptNo();

    const [result] = await conn.execute(
      `INSERT INTO payments (invoice_id, student_id, amount, payment_method, reference_no, receipt_no, payment_date, notes, status, verified_by, verified_at)
       VALUES (NULL, ?, ?, ?, ?, ?, CURDATE(), ?, 'verified', ?, NOW())`,
      [studentId, parseFloat(amount), method, referenceNo || null, receiptNo, notes || null, createdBy],
    );

    return queryOne(
      `SELECT p.*, CONCAT(u.first_name, ' ', u.last_name) as student_name, s.matric_no
       FROM payments p
       JOIN students s ON p.student_id = s.id
       JOIN users u ON s.user_id = u.id
       WHERE p.id = ?`,
      [result.insertId],
    );
  });
}

export async function getPaymentById(id) {
  const payment = await queryOne(
    `SELECT p.*, fi.invoice_no, fi.total_amount as invoice_total,
            fi.balance as invoice_balance, fi.status as invoice_status,
            CONCAT(u.first_name, ' ', u.last_name) as student_name,
            s.matric_no, s.id as student_id,
            CONCAT(vu.first_name, ' ', vu.last_name) as verified_by_name
     FROM payments p
     JOIN fee_invoices fi ON p.invoice_id = fi.id
     JOIN students s ON p.student_id = s.id
     JOIN users u ON s.user_id = u.id
     LEFT JOIN users vu ON p.verified_by = vu.id
     WHERE p.id = ?`,
    [id],
  );
  if (!payment) throw new NotFoundError('Payment');

  return payment;
}

export async function getStudentFeeSummary(studentId) {
  const student = await queryOne(
    `SELECT s.id, s.matric_no, CONCAT(u.first_name, ' ', u.last_name) as student_name,
            p.name as programme_name
     FROM students s
     JOIN users u ON s.user_id = u.id
     JOIN programmes p ON s.programme_id = p.id
     WHERE s.id = ?`,
    [studentId],
  );
  if (!student) throw new NotFoundError('Student');

  const invoices = await query(
    `SELECT fi.*, a.name as session_name, sem.name as semester_name
     FROM fee_invoices fi
     JOIN sessions a ON fi.session_id = a.id
     JOIN semesters sem ON fi.semester_id = sem.id
     WHERE fi.student_id = ?
     ORDER BY fi.created_at DESC`,
    [studentId],
  );

  const totals = await queryOne(
    `SELECT
       COALESCE(SUM(total_amount), 0) as total_due,
       COALESCE(SUM(paid_amount), 0) as total_paid,
       COALESCE(SUM(balance), 0) as total_balance
     FROM fee_invoices
     WHERE student_id = ?`,
    [studentId],
  );

  return {
    student,
    summary: {
      totalDue: parseFloat(totals.total_due),
      totalPaid: parseFloat(totals.total_paid),
      totalBalance: parseFloat(totals.total_balance),
    },
    invoices,
  };
}

export async function generateReceipt(paymentId) {
  const payment = await queryOne(
    `SELECT p.*, fi.invoice_no, fi.total_amount as invoice_total,
            fi.session_id, fi.semester_id,
            CONCAT(u.first_name, ' ', u.last_name) as student_name,
            s.matric_no,
            p2.name as programme_name,
            CONCAT(vu.first_name, ' ', vu.last_name) as verified_by_name
     FROM payments p
     JOIN fee_invoices fi ON p.invoice_id = fi.id
     JOIN students s ON p.student_id = s.id
     JOIN users u ON s.user_id = u.id
     JOIN programmes p2 ON s.programme_id = p2.id
     LEFT JOIN users vu ON p.verified_by = vu.id
     WHERE p.id = ?`,
    [paymentId],
  );
  if (!payment) throw new NotFoundError('Payment');

  const session = await queryOne('SELECT name FROM sessions WHERE id = ?', [payment.session_id]);
  const semester = await queryOne('SELECT name FROM semesters WHERE id = ?', [payment.semester_id]);

  const items = await query(
    `SELECT ii.*, ft.name as fee_type_name
     FROM invoice_items ii
     JOIN fee_types ft ON ii.fee_type_id = ft.id
     WHERE ii.invoice_id = ?`,
    [payment.invoice_id],
  );

  return {
    receiptNo: payment.receipt_no,
    receiptDate: payment.payment_date || payment.created_at,
    payment: {
      id: payment.id,
      amount: payment.amount,
      method: payment.payment_method,
      reference: payment.reference_no,
      status: payment.status,
      verifiedBy: payment.verified_by_name,
      verifiedAt: payment.verified_at,
    },
    student: {
      name: payment.student_name,
      matricNo: payment.matric_no,
      programme: payment.programme_name,
    },
    invoice: {
      no: payment.invoice_no,
      total: payment.invoice_total,
      session: session ? session.name : null,
      semester: semester ? semester.name : null,
    },
    items,
  };
}
