import { query, queryOne, transaction } from '../../config/database.js';
import { AppError, NotFoundError } from '../../middleware/errorHandler.js';
import { paginatedResponse, generateMatricNo } from '../../utils/helpers.js';

export async function listStudents({ page, limit, offset, sortBy, sortOrder, search, programmeId, levelId, status }) {
  let where = 'WHERE u.deleted_at IS NULL';
  const params = [];

  if (programmeId) { where += ' AND s.programme_id = ?'; params.push(programmeId); }
  if (levelId) { where += ' AND s.current_level_id = ?'; params.push(levelId); }
  if (status) { where += ' AND s.status = ?'; params.push(status); }
  if (search) {
    where += ' AND (u.first_name LIKE ? OR u.last_name LIKE ? OR u.email LIKE ? OR s.matric_no LIKE ?)';
    params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
  }

  const countResult = await query(
    `SELECT COUNT(*) as total FROM students s
     JOIN users u ON s.user_id = u.id ${where}`, params,
  );
  const total = countResult[0].total;

  const rows = await query(
    `SELECT s.id, s.matric_no, s.status, s.session_of_entry,
            u.id as user_id, u.first_name, u.last_name, u.email, u.phone, u.gender, u.avatar_url
     FROM students s
     JOIN users u ON s.user_id = u.id
     ${where}
     ORDER BY u.${['first_name','last_name','matric_no'].includes(sortBy) ? sortBy : 'last_name'} ${sortOrder}
     LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  );

  return paginatedResponse(rows, total, page, limit);
}

export async function getStudentById(studentId) {
  const student = await queryOne(
    `SELECT s.*, u.email, u.first_name, u.last_name, u.other_names, u.phone, u.gender,
            u.date_of_birth, u.address, u.avatar_url, u.is_verified
     FROM students s
     JOIN users u ON s.user_id = u.id
     WHERE s.id = ?`,
    [studentId],
  );
  if (!student) throw new NotFoundError('Student');
  return student;
}

export async function getStudentByUserId(userId) {
  const student = await queryOne(
    `SELECT s.*, u.email, u.first_name, u.last_name, u.phone
     FROM students s
     JOIN users u ON s.user_id = u.id
     WHERE s.user_id = ?`,
    [userId],
  );
  if (!student) throw new NotFoundError('Student record');

  // If the matric_no is a temp placeholder, the profile setup isn't complete yet.
  // Return the record but include a flag so callers can detect this state.
  student.profileComplete = !!(student.matric_no && !student.matric_no.startsWith('TEMP-') && student.programme_id);

  return student;
}

export async function createStudent(data) {
  let studentId;
  await transaction(async (conn) => {
    const existingUser = await conn.execute('SELECT id FROM users WHERE email = ?', [data.email]);
    let userId;

    if (existingUser[0].length > 0) {
      userId = existingUser[0][0].id;
    } else {
      const bcrypt = (await import('bcryptjs')).default;
      const passwordHash = await bcrypt.hash(data.password || 'password123', 12);
      const [userResult] = await conn.execute(
        `INSERT INTO users (role_id, email, password_hash, first_name, last_name, phone, gender, date_of_birth, address, is_verified)
         VALUES (4, ?, ?, ?, ?, ?, ?, ?, ?, TRUE)`,
        [data.email, passwordHash, data.firstName, data.lastName, data.phone || null, data.gender || null, data.dateOfBirth || null, data.address || null],
      );
      userId = userResult.insertId;
    }

    const programme = await conn.execute('SELECT code FROM programmes WHERE id = ?', [data.programmeId]);
    if (programme[0].length === 0) throw new NotFoundError('Programme');

    const [studentResult] = await conn.execute(
      'SELECT COUNT(*) as count FROM students WHERE programme_id = ?',
      [data.programmeId],
    );
    const matricNo = generateMatricNo(programme[0][0].code, data.yearOfEntry || new Date().getFullYear(), studentResult[0].count + 1);

    const [result] = await conn.execute(
      `INSERT INTO students (user_id, matric_no, programme_id, current_level_id, session_of_entry, status)
       VALUES (?, ?, ?, ?, ?, 'active')`,
      [userId, matricNo, data.programmeId, data.levelId || 1, data.yearOfEntry || new Date().getFullYear()],
    );

    studentId = result.insertId;
  });
  return getStudentById(studentId);
}

export async function updateStudent(studentId, data) {
  const student = await queryOne('SELECT id, user_id FROM students WHERE id = ?', [studentId]);
  if (!student) throw new NotFoundError('Student');

  const fields = [];
  const values = [];

  if (data.programmeId) { fields.push('programme_id = ?'); values.push(data.programmeId); }
  if (data.levelId) { fields.push('current_level_id = ?'); values.push(data.levelId); }
  if (data.status) { fields.push('status = ?'); values.push(data.status); }

  if (fields.length > 0) {
    values.push(studentId);
    await query(`UPDATE students SET ${fields.join(', ')} WHERE id = ?`, values);
  }

  const userFields = ['firstName', 'lastName', 'phone', 'gender', 'dateOfBirth', 'address', 'isActive'];
  const userUpdates = [];
  const userValues = [];
  for (const f of userFields) {
    if (data[f] !== undefined) {
      userUpdates.push(f.replace(/([A-Z])/g, '_$1').toLowerCase() + ' = ?');
      userValues.push(data[f]);
    }
  }
  if (userUpdates.length > 0) {
    userValues.push(student.user_id);
    await query(`UPDATE users SET ${userUpdates.join(', ')} WHERE id = ?`, userValues);
  }

  return getStudentById(studentId);
}

export async function completeProfile(userId, data) {
  let studentId;
  await transaction(async (conn) => {
    // A stub students row is created at registration time (with a TEMP matric_no).
    // So "profile already exists" should only block if the real matric_no is already set,
    // not if the stub row is there. We UPDATE the stub rather than INSERT again.
    const existing = await conn.execute('SELECT id, matric_no FROM students WHERE user_id = ?', [userId]);

    if (existing[0].length > 0) {
      const row = existing[0][0];
      studentId = row.id;

      // If they already have a real (non-temp) matric_no, block re-submission
      if (row.matric_no && !row.matric_no.startsWith('TEMP-')) {
        throw new AppError('Student profile already completed', 400, 'PROFILE_EXISTS');
      }

      // Check the requested matric_no isn't taken by another student
      const matricTaken = await conn.execute(
        'SELECT id FROM students WHERE matric_no = ? AND id != ?', [data.matricNo, studentId],
      );
      if (matricTaken[0].length > 0) {
        throw new AppError('Matric number already taken', 400, 'MATRIC_TAKEN');
      }

      // Update the stub row with real profile data
      await conn.execute(
        `UPDATE students SET matric_no = ?, programme_id = ?, current_level_id = ?, session_of_entry = ?
         WHERE id = ?`,
        [data.matricNo, data.programmeId, data.levelId, data.yearOfEntry, studentId],
      );
    } else {
      // No stub row — insert fresh (handles edge cases like admin-created users)
      const matricTaken = await conn.execute(
        'SELECT id FROM students WHERE matric_no = ?', [data.matricNo],
      );
      if (matricTaken[0].length > 0) {
        throw new AppError('Matric number already taken', 400, 'MATRIC_TAKEN');
      }

      const [result] = await conn.execute(
        `INSERT INTO students (user_id, matric_no, programme_id, current_level_id, session_of_entry, status)
         VALUES (?, ?, ?, ?, ?, 'active')`,
        [userId, data.matricNo, data.programmeId, data.levelId, data.yearOfEntry],
      );
      studentId = result.insertId;
    }
  });

  return getStudentById(studentId);
}

export async function getStudentCourses(studentId, semesterId) {
  let where = 'WHERE e.student_id = ? AND e.status IN ("registered", "approved")';
  const params = [studentId];

  if (semesterId) {
    where += ' AND e.semester_id = ?';
    params.push(semesterId);
  }

  return query(
    `SELECT c.id, c.code, c.title, c.credit_units, c.is_elective,
            e.id as enrollment_id, e.status as enrollment_status, e.registered_at,
            COALESCE(r.total_score, 0) as total_score, r.grade, r.grade_point,
            r.status as result_status
     FROM enrollments e
     JOIN courses c ON e.course_id = c.id
     LEFT JOIN results r ON r.enrollment_id = e.id
     ${where}
     ORDER BY c.code`,
    params,
  );
}

export async function getStudentTimetable(studentId, semesterId) {
  return query(
    `SELECT tt.id, tt.day_of_week, tt.start_time, tt.end_time, tt.group_name,
            c.code as course_code, c.title as course_title,
            v.name as venue_name, v.building,
            CONCAT(u.first_name, ' ', u.last_name) as lecturer_name
     FROM timetable_entries tt
     JOIN course_lecturers cl ON tt.course_id = cl.course_id AND tt.lecturer_id = cl.user_id
     JOIN courses c ON tt.course_id = c.id
     JOIN venues v ON tt.venue_id = v.id
     JOIN users u ON tt.lecturer_id = u.id
     JOIN enrollments e ON e.course_id = tt.course_id AND e.student_id = ?
     WHERE tt.semester_id = ? AND tt.is_active = TRUE
     ORDER BY FIELD(tt.day_of_week, 'monday','tuesday','wednesday','thursday','friday','saturday'), tt.start_time`,
    [studentId, semesterId],
  );
}

export async function getStudentPayments(studentId) {
  return query(
    `SELECT fi.id, fi.invoice_no, fi.total_amount, fi.paid_amount, fi.balance, fi.due_date, fi.status,
            p.id as payment_id, p.amount as payment_amount, p.reference_no, p.receipt_no,
            p.payment_date, p.payment_method, p.status as payment_status
     FROM fee_invoices fi
     LEFT JOIN payments p ON p.invoice_id = fi.id
     WHERE fi.student_id = ?
     ORDER BY fi.created_at DESC`,
    [studentId],
  );
}
