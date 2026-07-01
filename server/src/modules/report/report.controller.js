import * as reportService from './report.service.js';
import { toCamelCase } from '../../utils/helpers.js';

export async function getDashboard(req, res, next) {
  try {
    const stats = await reportService.getDashboardStats();
    res.json({ status: 'success', data: stats });
  } catch (error) { next(error); }
}

export async function getMyStudentDashboard(req, res, next) {
  try {
    const { getStudentByUserId } = await import('../student/student.service.js');
    const student = await getStudentByUserId(req.user.id);
    const stats = await reportService.getStudentDashboardStats(student.id);
    res.json({ status: 'success', data: toCamelCase(stats) });
  } catch (error) { next(error); }
}

export async function getStudentDashboard(req, res, next) {
  try {
    const stats = await reportService.getStudentDashboardStats(req.params.studentId || req.query.studentId);
    res.json({ status: 'success', data: stats });
  } catch (error) { next(error); }
}

export async function getLecturerDashboard(req, res, next) {
  try {
    const stats = await reportService.getLecturerDashboardStats(req.user.id, req.query.semesterId);
    res.json({ status: 'success', data: toCamelCase(stats) });
  } catch (error) { next(error); }
}

export async function getAdminDashboard(req, res, next) {
  try {
    const stats = await reportService.getAdminDashboardStats();
    res.json({ status: 'success', data: toCamelCase(stats) });
  } catch (error) { next(error); }
}

export async function exportStudents(req, res, next) {
  try {
    const result = await reportService.exportStudentsCSV(req.query);
    const csv = generateCSV(result.headers, result.rows);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=students_export_${Date.now()}.csv`);
    res.send(csv);
  } catch (error) { next(error); }
}

export async function exportResults(req, res, next) {
  try {
    const result = await reportService.exportResultsCSV(req.params.courseId, req.query.semesterId);
    const csv = generateCSV(result.headers, result.rows);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=results_${result.courseInfo.code}_${Date.now()}.csv`);
    res.send(csv);
  } catch (error) { next(error); }
}

export async function exportPayments(req, res, next) {
  try {
    const result = await reportService.exportPaymentsCSV(req.query);
    const csv = generateCSV(result.headers, result.rows);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=payments_export_${Date.now()}.csv`);
    res.send(csv);
  } catch (error) { next(error); }
}

export async function getAuditLogs(req, res, next) {
  try {
    const result = await reportService.getSystemAuditLogs(
      { ...req.pagination, ...req.query },
      req.query,
    );
    res.json({ status: 'success', ...result });
  } catch (error) { next(error); }
}

function generateCSV(headers, rows) {
  const escape = (val) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const headerLine = headers.map(escape).join(',');
  const dataLines = rows.map((row) => row.map(escape).join(','));
  return [headerLine, ...dataLines].join('\r\n') + '\r\n';
}