import { queryOne } from '../../config/database.js';
import { NotFoundError } from '../../middleware/errorHandler.js';
import * as attendanceService from './attendance.service.js';

export async function mark(req, res, next) {
  try {
    const { enrollmentId, sessionId, semesterId, date, status } = req.body;
    const result = await attendanceService.markAttendance(enrollmentId, sessionId, semesterId, date, status, req.user.id);
    res.json({ status: 'success', data: result });
  } catch (error) { next(error); }
}

export async function bulk(req, res, next) {
  try {
    const { records } = req.body;
    const result = await attendanceService.markBulkAttendance(records);
    res.json({ status: 'success', data: result });
  } catch (error) { next(error); }
}

export async function getByCourse(req, res, next) {
  try {
    const { courseId } = req.params;
    const { sessionId, semesterId } = req.query;
    const result = await attendanceService.getAttendanceByCourse(courseId, sessionId, semesterId);
    res.json({ status: 'success', data: result });
  } catch (error) { next(error); }
}

export async function getByStudent(req, res, next) {
  try {
    const { studentId } = req.params;
    const { sessionId, semesterId } = req.query;
    const result = await attendanceService.getAttendanceByStudent(studentId, sessionId, semesterId);
    res.json({ status: 'success', data: result });
  } catch (error) { next(error); }
}

export async function getStats(req, res, next) {
  try {
    const { courseId } = req.params;
    const { sessionId, semesterId } = req.query;
    const result = await attendanceService.getAttendanceStats(courseId, sessionId, semesterId);
    res.json({ status: 'success', data: result });
  } catch (error) { next(error); }
}

export async function getMy(req, res, next) {
  try {
    const student = await queryOne(
      'SELECT id FROM students WHERE user_id = ?', [req.user.id],
    );
    if (!student) throw new NotFoundError('Student record');
    const { sessionId, semesterId } = req.query;
    const result = await attendanceService.getAttendanceByStudent(student.id, sessionId, semesterId);
    res.json({ status: 'success', data: result });
  } catch (error) { next(error); }
}

export async function update(req, res, next) {
  try {
    const { status, remarks } = req.body;
    const result = await attendanceService.updateAttendance(req.params.id, status, remarks);
    res.json({ status: 'success', data: result });
  } catch (error) { next(error); }
}
