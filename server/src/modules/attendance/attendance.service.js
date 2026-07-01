import { query, queryOne, transaction } from '../../config/database.js';
import { NotFoundError, ValidationError } from '../../middleware/errorHandler.js';
import { paginatedResponse } from '../../utils/helpers.js';

// attendance table schema:
//   id, enrollment_id, session_id, semester_id, date, status, marked_by, remarks, created_at
// Access student/course info by joining through enrollments

export async function markAttendance(enrollmentId, sessionId, semesterId, date, status, markedBy) {
  if (!['present', 'absent', 'late', 'excused'].includes(status)) {
    throw new ValidationError('Invalid attendance status');
  }

  const enrollment = await queryOne('SELECT id FROM enrollments WHERE id = ?', [enrollmentId]);
  if (!enrollment) throw new NotFoundError('Enrollment');

  const existing = await queryOne(
    `SELECT id FROM attendance
     WHERE enrollment_id = ? AND session_id = ? AND semester_id = ? AND date = ?`,
    [enrollmentId, sessionId, semesterId, date],
  );

  if (existing) {
    await query(
      `UPDATE attendance SET status = ?, marked_by = ?, remarks = COALESCE(remarks, remarks)
       WHERE id = ?`,
      [status, markedBy, existing.id],
    );
    return getAttendanceRecord(existing.id);
  }

  const result = await query(
    `INSERT INTO attendance (enrollment_id, session_id, semester_id, date, status, marked_by)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [enrollmentId, sessionId, semesterId, date, status, markedBy],
  );

  return getAttendanceRecord(result.insertId);
}

async function getAttendanceRecord(id) {
  return queryOne(
    `SELECT a.*,
            CONCAT(u.first_name, ' ', u.last_name) as student_name,
            s.matric_no, c.code as course_code, c.title as course_title
     FROM attendance a
     JOIN enrollments e ON a.enrollment_id = e.id
     JOIN students s ON e.student_id = s.id
     JOIN users u ON s.user_id = u.id
     JOIN courses c ON e.course_id = c.id
     WHERE a.id = ?`,
    [id],
  );
}

export async function markBulkAttendance(records) {
  if (!Array.isArray(records) || records.length === 0) {
    throw new ValidationError('Records array is required');
  }

  return transaction(async (conn) => {
    const results = [];

    for (const record of records) {
      const { enrollmentId, sessionId, semesterId, date, status, markedBy } = record;

      if (!['present', 'absent', 'late', 'excused'].includes(status)) {
        throw new ValidationError(`Invalid status "${status}" for enrollment ${enrollmentId}`);
      }

      const enrollment = await conn.execute(
        'SELECT id FROM enrollments WHERE id = ?',
        [enrollmentId],
      );
      if (enrollment[0].length === 0) {
        throw new NotFoundError(`Enrollment ${enrollmentId}`);
      }

      const existing = await conn.execute(
        `SELECT id FROM attendance
         WHERE enrollment_id = ? AND session_id = ? AND semester_id = ? AND date = ?`,
        [enrollmentId, sessionId, semesterId, date],
      );

      let id;
      if (existing[0].length > 0) {
        id = existing[0][0].id;
        await conn.execute(
          `UPDATE attendance SET status = ?, marked_by = ? WHERE id = ?`,
          [status, markedBy, id],
        );
      } else {
        const [insertResult] = await conn.execute(
          `INSERT INTO attendance (enrollment_id, session_id, semester_id, date, status, marked_by)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [enrollmentId, sessionId, semesterId, date, status, markedBy],
        );
        id = insertResult.insertId;
      }

      results.push({ id, enrollmentId, status });
    }

    return { markedCount: results.length, records: results };
  });
}

export async function getAttendanceByCourse(courseId, sessionId, semesterId) {
  const course = await queryOne('SELECT id, code, title FROM courses WHERE id = ?', [courseId]);
  if (!course) throw new NotFoundError('Course');

  const rows = await query(
    `SELECT a.id, a.date, a.status, a.marked_by, a.remarks, a.created_at,
            e.id as enrollment_id,
            s.id as student_id, s.matric_no,
            CONCAT(u.first_name, ' ', u.last_name) as student_name,
            u.email as student_email
     FROM attendance a
     JOIN enrollments e ON a.enrollment_id = e.id
     JOIN students s ON e.student_id = s.id
     JOIN users u ON s.user_id = u.id
     WHERE e.course_id = ? AND a.session_id = ? AND a.semester_id = ?
     ORDER BY a.date DESC, u.last_name ASC`,
    [courseId, sessionId, semesterId],
  );

  return {
    course: { id: course.id, code: course.code, title: course.title },
    records: rows,
  };
}

export async function getAttendanceByStudent(studentId, sessionId, semesterId) {
  const student = await queryOne(
    `SELECT s.id, s.matric_no, CONCAT(u.first_name, ' ', u.last_name) as student_name
     FROM students s
     JOIN users u ON s.user_id = u.id
     WHERE s.id = ?`,
    [studentId],
  );
  if (!student) throw new NotFoundError('Student');

  let where = 'WHERE e.student_id = ?';
  const params = [studentId];

  if (sessionId) { where += ' AND a.session_id = ?'; params.push(sessionId); }
  if (semesterId) { where += ' AND a.semester_id = ?'; params.push(semesterId); }

  const rows = await query(
    `SELECT a.id, a.date, a.status, a.remarks, a.created_at,
            c.code as course_code, c.title as course_title,
            CONCAT(mu.first_name, ' ', mu.last_name) as marked_by_name
     FROM attendance a
     JOIN enrollments e ON a.enrollment_id = e.id
     JOIN courses c ON e.course_id = c.id
     LEFT JOIN users mu ON a.marked_by = mu.id
     ${where}
     ORDER BY a.date DESC, c.code ASC`,
    params,
  );

  return { student, records: rows };
}

export async function getAttendanceStats(courseId, sessionId, semesterId) {
  const course = await queryOne('SELECT id, code, title FROM courses WHERE id = ?', [courseId]);
  if (!course) throw new NotFoundError('Course');

  const students = await query(
    `SELECT DISTINCT s.id as student_id, s.matric_no,
            CONCAT(u.first_name, ' ', u.last_name) as student_name,
            e.id as enrollment_id
     FROM enrollments e
     JOIN students s ON e.student_id = s.id
     JOIN users u ON s.user_id = u.id
     WHERE e.course_id = ? AND e.status IN ('registered', 'approved')
     ORDER BY u.last_name ASC`,
    [courseId],
  );

  const stats = [];

  for (const student of students) {
    const counts = await queryOne(
      `SELECT
         COUNT(*) as total,
         SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END) as present,
         SUM(CASE WHEN status = 'absent' THEN 1 ELSE 0 END) as absent,
         SUM(CASE WHEN status = 'late' THEN 1 ELSE 0 END) as late,
         SUM(CASE WHEN status = 'excused' THEN 1 ELSE 0 END) as excused
       FROM attendance
       WHERE enrollment_id = ? AND session_id = ? AND semester_id = ?`,
      [student.enrollment_id, sessionId, semesterId],
    );

    stats.push({
      studentId: student.student_id,
      matricNo: student.matric_no,
      studentName: student.student_name,
      total: counts.total || 0,
      present: counts.present || 0,
      absent: counts.absent || 0,
      late: counts.late || 0,
      excused: counts.excused || 0,
      percentage: counts.total > 0
        ? Math.round(((counts.present + counts.late) / counts.total) * 10000) / 100
        : 0,
    });
  }

  return { course, stats };
}

export async function updateAttendance(id, status, remarks) {
  if (!['present', 'absent', 'late', 'excused'].includes(status)) {
    throw new ValidationError('Invalid attendance status');
  }

  const record = await queryOne('SELECT id FROM attendance WHERE id = ?', [id]);
  if (!record) throw new NotFoundError('Attendance record');

  const fields = ['status = ?'];
  const values = [status];

  if (remarks !== undefined) {
    fields.push('remarks = ?');
    values.push(remarks);
  }

  values.push(id);
  await query(`UPDATE attendance SET ${fields.join(', ')} WHERE id = ?`, values);

  return getAttendanceRecord(id);
}
