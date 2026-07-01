import { query, queryOne } from '../../config/database.js';
import { NotFoundError, ConflictError } from '../../middleware/errorHandler.js';
import { paginatedResponse } from '../../utils/helpers.js';

function buildPaginationArgs({ page, limit, offset, sortBy, sortOrder, search }) {
  const allowedSorts = ['created_at', 'name', 'code', 'title'];
  const sort = allowedSorts.includes(sortBy) ? sortBy : 'created_at';
  return { page, limit, offset, sort, sortOrder, search };
}

export async function listSessions(pagination) {
  const { page, limit, offset, sort, sortOrder, search } = buildPaginationArgs(pagination);
  let where = '';
  const params = [];

  if (search) {
    where += ' WHERE name LIKE ?';
    params.push(`%${search}%`);
  }

  const countResult = await query(
    `SELECT COUNT(*) as total FROM sessions${where}`, params,
  );
  const total = countResult[0].total;

  const rows = await query(
    `SELECT * FROM sessions${where}
     ORDER BY ${sort} ${sortOrder}
     LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  );

  return paginatedResponse(rows, total, page, limit);
}

export async function getSessionById(id) {
  const session = await queryOne('SELECT * FROM sessions WHERE id = ?', [id]);
  if (!session) throw new NotFoundError('Academic session');
  return session;
}

export async function createSession(data) {
  const startDate = data.startDate || data.start_date || null;
  const endDate = data.endDate || data.end_date || null;
  const result = await query(
    `INSERT INTO sessions (name, start_date, end_date)
     VALUES (?, ?, ?)`,
    [data.name, startDate, endDate],
  );
  return getSessionById(result.insertId);
}

export async function updateSession(id, data) {
  const session = await queryOne('SELECT id FROM sessions WHERE id = ?', [id]);
  if (!session) throw new NotFoundError('Academic session');

  const fields = [];
  const values = [];

  if (data.name !== undefined) { fields.push('name = ?'); values.push(data.name); }
  const startDate = data.startDate ?? data.start_date;
  const endDate = data.endDate ?? data.end_date;
  if (startDate !== undefined) { fields.push('start_date = ?'); values.push(startDate); }
  if (endDate !== undefined) { fields.push('end_date = ?'); values.push(endDate); }

  if (fields.length > 0) {
    values.push(id);
    await query(`UPDATE sessions SET ${fields.join(', ')} WHERE id = ?`, values);
  }

  return getSessionById(id);
}

export async function deleteSession(id) {
  const session = await queryOne('SELECT id FROM sessions WHERE id = ?', [id]);
  if (!session) throw new NotFoundError('Academic session');
  await query('DELETE FROM sessions WHERE id = ?', [id]);
}

export async function setCurrentSession(id) {
  const session = await queryOne('SELECT id FROM sessions WHERE id = ?', [id]);
  if (!session) throw new NotFoundError('Academic session');

  await query('UPDATE sessions SET is_current = FALSE WHERE is_current = TRUE');
  await query('UPDATE sessions SET is_current = TRUE WHERE id = ?', [id]);

  return getSessionById(id);
}

export async function listSemesters(pagination, filters = {}) {
  const { page, limit, offset, sort, sortOrder } = buildPaginationArgs(pagination);
  let where = '';
  const params = [];

  if (filters.sessionId) {
    where += ' WHERE s.session_id = ?';
    params.push(filters.sessionId);
  }
  if (filters.isCurrent !== undefined) {
    where += where ? ' AND s.is_current = ?' : ' WHERE s.is_current = ?';
    params.push(filters.isCurrent);
  }

  const countResult = await query(
    `SELECT COUNT(*) as total FROM semesters${where}`, params,
  );
  const total = countResult[0].total;

  const rows = await query(
    `SELECT s.*, a.name as session_name
     FROM semesters s
     JOIN sessions a ON s.session_id = a.id${where}
     ORDER BY s.${sort} ${sortOrder}
     LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  );

  return paginatedResponse(rows, total, page, limit);
}

export async function getSemesterById(id) {
  const semester = await queryOne(
    `SELECT s.*, a.name as session_name
     FROM semesters s
     JOIN sessions a ON s.session_id = a.id
     WHERE s.id = ?`,
    [id],
  );
  if (!semester) throw new NotFoundError('Semester');
  return semester;
}

export async function createSemester(data) {
  const session = await queryOne('SELECT id FROM sessions WHERE id = ?', [data.sessionId]);
  if (!session) throw new NotFoundError('Academic session');

  const result = await query(
    `INSERT INTO semesters (session_id, name, start_date, end_date)
     VALUES (?, ?, ?, ?)`,
    [data.sessionId, data.name, data.startDate || null, data.endDate || null],
  );
  return getSemesterById(result.insertId);
}

export async function updateSemester(id, data) {
  const semester = await queryOne('SELECT id FROM semesters WHERE id = ?', [id]);
  if (!semester) throw new NotFoundError('Semester');

  const fields = [];
  const values = [];

  if (data.sessionId !== undefined) { fields.push('session_id = ?'); values.push(data.sessionId); }
  if (data.name !== undefined) { fields.push('name = ?'); values.push(data.name); }
  if (data.startDate !== undefined) { fields.push('start_date = ?'); values.push(data.startDate); }
  if (data.endDate !== undefined) { fields.push('end_date = ?'); values.push(data.endDate); }

  if (fields.length > 0) {
    values.push(id);
    await query(`UPDATE semesters SET ${fields.join(', ')} WHERE id = ?`, values);
  }

  return getSemesterById(id);
}

export async function deleteSemester(id) {
  const semester = await queryOne('SELECT id FROM semesters WHERE id = ?', [id]);
  if (!semester) throw new NotFoundError('Semester');
  await query('DELETE FROM semesters WHERE id = ?', [id]);
}

export async function setCurrentSemester(id) {
  const semester = await queryOne('SELECT id FROM semesters WHERE id = ?', [id]);
  if (!semester) throw new NotFoundError('Semester');

  await query('UPDATE semesters SET is_current = FALSE WHERE is_current = TRUE');
  await query('UPDATE semesters SET is_current = TRUE WHERE id = ?', [id]);

  return getSemesterById(id);
}

export async function listDepartments(pagination, search) {
  const { page, limit, offset, sort, sortOrder } = buildPaginationArgs(pagination);
  let where = '';
  const params = [];

  if (search) {
    where += ' WHERE name LIKE ? OR code LIKE ?';
    params.push(`%${search}%`, `%${search}%`);
  }

  const countResult = await query(
    `SELECT COUNT(*) as total FROM departments${where}`, params,
  );
  const total = countResult[0].total;

  const rows = await query(
    `SELECT * FROM departments${where}
     ORDER BY ${sort} ${sortOrder}
     LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  );

  return paginatedResponse(rows, total, page, limit);
}

export async function getDepartmentById(id) {
  const department = await queryOne('SELECT * FROM departments WHERE id = ?', [id]);
  if (!department) throw new NotFoundError('Department');
  return department;
}

export async function createDepartment(data) {
  const existing = await queryOne('SELECT id FROM departments WHERE code = ?', [data.code]);
  if (existing) throw new ConflictError('Department code already exists');

  const result = await query(
    `INSERT INTO departments (name, code, description)
     VALUES (?, ?, ?)`,
    [data.name, data.code, data.description || null],
  );
  return getDepartmentById(result.insertId);
}

export async function updateDepartment(id, data) {
  const department = await queryOne('SELECT id FROM departments WHERE id = ?', [id]);
  if (!department) throw new NotFoundError('Department');

  if (data.code) {
    const existing = await queryOne('SELECT id FROM departments WHERE code = ? AND id != ?', [data.code, id]);
    if (existing) throw new ConflictError('Department code already in use');
  }

  const fields = [];
  const values = [];

  if (data.name !== undefined) { fields.push('name = ?'); values.push(data.name); }
  if (data.code !== undefined) { fields.push('code = ?'); values.push(data.code); }
  if (data.description !== undefined) { fields.push('description = ?'); values.push(data.description); }

  if (fields.length > 0) {
    values.push(id);
    await query(`UPDATE departments SET ${fields.join(', ')} WHERE id = ?`, values);
  }

  return getDepartmentById(id);
}

export async function deleteDepartment(id) {
  const department = await queryOne('SELECT id FROM departments WHERE id = ?', [id]);
  if (!department) throw new NotFoundError('Department');
  await query('DELETE FROM departments WHERE id = ?', [id]);
}

export async function listProgrammes(pagination, departmentId) {
  const { page, limit, offset, sort, sortOrder, search } = buildPaginationArgs(pagination);
  let where = '';
  const params = [];

  if (departmentId) {
    where += ' WHERE p.department_id = ?';
    params.push(departmentId);
  }

  if (search) {
    where += where ? ' AND' : ' WHERE';
    where += ' (p.name LIKE ? OR p.code LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }

  const countResult = await query(
    `SELECT COUNT(*) as total FROM programmes p${where}`, params,
  );
  const total = countResult[0].total;

  const rows = await query(
    `SELECT p.*, d.name as department_name, d.code as department_code
     FROM programmes p
     JOIN departments d ON p.department_id = d.id${where}
     ORDER BY p.${sort} ${sortOrder}
     LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  );

  return paginatedResponse(rows, total, page, limit);
}

export async function getProgrammeById(id) {
  const programme = await queryOne(
    `SELECT p.*, d.name as department_name, d.code as department_code
     FROM programmes p
     JOIN departments d ON p.department_id = d.id
     WHERE p.id = ?`,
    [id],
  );
  if (!programme) throw new NotFoundError('Programme');
  return programme;
}

export async function createProgramme(data) {
  const existing = await queryOne('SELECT id FROM programmes WHERE code = ?', [data.code]);
  if (existing) throw new ConflictError('Programme code already exists');

  const dept = await queryOne('SELECT id FROM departments WHERE id = ?', [data.departmentId]);
  if (!dept) throw new NotFoundError('Department');

  const result = await query(
    `INSERT INTO programmes (department_id, name, code, duration_years)
     VALUES (?, ?, ?, ?)`,
    [data.departmentId, data.name, data.code, data.durationYears || null],
  );
  return getProgrammeById(result.insertId);
}

export async function updateProgramme(id, data) {
  const programme = await queryOne('SELECT id FROM programmes WHERE id = ?', [id]);
  if (!programme) throw new NotFoundError('Programme');

  if (data.code) {
    const existing = await queryOne('SELECT id FROM programmes WHERE code = ? AND id != ?', [data.code, id]);
    if (existing) throw new ConflictError('Programme code already in use');
  }

  const fields = [];
  const values = [];

  if (data.departmentId !== undefined) { fields.push('department_id = ?'); values.push(data.departmentId); }
  if (data.name !== undefined) { fields.push('name = ?'); values.push(data.name); }
  if (data.code !== undefined) { fields.push('code = ?'); values.push(data.code); }
  if (data.durationYears !== undefined) { fields.push('duration_years = ?'); values.push(data.durationYears); }

  if (fields.length > 0) {
    values.push(id);
    await query(`UPDATE programmes SET ${fields.join(', ')} WHERE id = ?`, values);
  }

  return getProgrammeById(id);
}

export async function deleteProgramme(id) {
  const programme = await queryOne('SELECT id FROM programmes WHERE id = ?', [id]);
  if (!programme) throw new NotFoundError('Programme');
  await query('DELETE FROM programmes WHERE id = ?', [id]);
}

export async function listCourses(pagination, { programmeId, levelId, semesterId, search, lecturerId } = {}) {
  const { page, limit, offset, sort, sortOrder } = buildPaginationArgs(pagination);
  let where = '';
  const params = [];

  if (programmeId) {
    where += ' WHERE c.programme_id = ?';
    params.push(programmeId);
  }
  if (levelId) {
    where += where ? ' AND' : ' WHERE';
    where += ' c.level_id = ?';
    params.push(levelId);
  }
  if (semesterId) {
    where += where ? ' AND' : ' WHERE';
    where += ' c.semester_id = ?';
    params.push(semesterId);
  }
  if (search) {
    where += where ? ' AND' : ' WHERE';
    where += ' (c.title LIKE ? OR c.code LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }
  if (lecturerId) {
    where += where ? ' AND' : ' WHERE';
    where += ' cl.user_id = ?';
    params.push(lecturerId);
  }

  const countResult = await query(
    `SELECT COUNT(DISTINCT c.id) as total FROM courses c
     LEFT JOIN course_lecturers cl ON c.id = cl.course_id${where}`, params,
  );
  const total = countResult[0].total;

  const rows = await query(
    `SELECT c.*, p.name as programme_name, p.code as programme_code,
            l.name as level_name, s.name as semester_name,
            GROUP_CONCAT(DISTINCT CONCAT(u.first_name, ' ', u.last_name) SEPARATOR ', ') as lecturers
     FROM courses c
     JOIN programmes p ON c.programme_id = p.id
     JOIN levels l ON c.level_id = l.id
     JOIN semesters s ON c.semester_id = s.id
     LEFT JOIN course_lecturers cl ON c.id = cl.course_id
     LEFT JOIN users u ON cl.user_id = u.id
     ${where}
     GROUP BY c.id
     ORDER BY c.${sort} ${sortOrder}
     LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  );

  return paginatedResponse(rows, total, page, limit);
}

export async function getCourseById(id) {
  const course = await queryOne(
    `SELECT c.*, p.name as programme_name, p.code as programme_code,
            l.name as level_name, s.name as semester_name
     FROM courses c
     JOIN programmes p ON c.programme_id = p.id
     JOIN levels l ON c.level_id = l.id
     JOIN semesters s ON c.semester_id = s.id
     WHERE c.id = ?`,
    [id],
  );
  if (!course) throw new NotFoundError('Course');

  const lecturers = await query(
    `SELECT u.id, u.first_name, u.last_name, u.email
     FROM course_lecturers cl
     JOIN users u ON cl.user_id = u.id
     WHERE cl.course_id = ?`,
    [id],
  );

  return { ...course, lecturers };
}

export async function createCourse(data) {
  const programme = await queryOne('SELECT id FROM programmes WHERE id = ?', [data.programmeId]);
  if (!programme) throw new NotFoundError('Programme');

  const level = await queryOne('SELECT id FROM levels WHERE id = ?', [data.levelId]);
  if (!level) throw new NotFoundError('Level');

  const semester = await queryOne('SELECT id FROM semesters WHERE id = ?', [data.semesterId]);
  if (!semester) throw new NotFoundError('Semester');

  const existing = await queryOne('SELECT id FROM courses WHERE code = ?', [data.code]);
  if (existing) throw new ConflictError('Course code already exists');

  const result = await query(
    `INSERT INTO courses (programme_id, level_id, semester_id, code, title, credit_units, is_elective)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [data.programmeId, data.levelId, data.semesterId, data.code, data.title, data.creditUnits, data.isElective || false],
  );

  if (data.lecturerIds && Array.isArray(data.lecturerIds)) {
    for (const userId of data.lecturerIds) {
      await query(
        'INSERT INTO course_lecturers (course_id, user_id, session_id, semester_id) VALUES (?, ?, ?, ?)',
        [result.insertId, userId, data.sessionId || null, data.semesterId],
      );
    }
  }

  return getCourseById(result.insertId);
}

export async function updateCourse(id, data) {
  const course = await queryOne('SELECT id FROM courses WHERE id = ?', [id]);
  if (!course) throw new NotFoundError('Course');

  if (data.code) {
    const existing = await queryOne('SELECT id FROM courses WHERE code = ? AND id != ?', [data.code, id]);
    if (existing) throw new ConflictError('Course code already in use');
  }

  const fields = [];
  const values = [];

  if (data.programmeId !== undefined) { fields.push('programme_id = ?'); values.push(data.programmeId); }
  if (data.levelId !== undefined) { fields.push('level_id = ?'); values.push(data.levelId); }
  if (data.semesterId !== undefined) { fields.push('semester_id = ?'); values.push(data.semesterId); }
  if (data.code !== undefined) { fields.push('code = ?'); values.push(data.code); }
  if (data.title !== undefined) { fields.push('title = ?'); values.push(data.title); }
  if (data.creditUnits !== undefined) { fields.push('credit_units = ?'); values.push(data.creditUnits); }
  if (data.isElective !== undefined) { fields.push('is_elective = ?'); values.push(data.isElective); }

  if (fields.length > 0) {
    values.push(id);
    await query(`UPDATE courses SET ${fields.join(', ')} WHERE id = ?`, values);
  }

  if (data.lecturerIds && Array.isArray(data.lecturerIds)) {
    await query('DELETE FROM course_lecturers WHERE course_id = ?', [id]);
    for (const userId of data.lecturerIds) {
      await query(
        'INSERT INTO course_lecturers (course_id, user_id, session_id, semester_id) VALUES (?, ?, ?, ?)',
        [id, userId, data.sessionId || null, data.semesterId || null],
      );
    }
  }

  return getCourseById(id);
}

export async function deleteCourse(id) {
  const course = await queryOne('SELECT id FROM courses WHERE id = ?', [id]);
  if (!course) throw new NotFoundError('Course');
  await query('DELETE FROM course_lecturers WHERE course_id = ?', [id]);
  await query('DELETE FROM courses WHERE id = ?', [id]);
}

export async function listVenues(pagination) {
  const { page, limit, offset } = buildPaginationArgs(pagination);

  const countResult = await query('SELECT COUNT(*) as total FROM venues');
  const total = countResult[0].total;

  const rows = await query(
    `SELECT * FROM venues
     ORDER BY name ASC
     LIMIT ? OFFSET ?`,
    [limit, offset],
  );

  return paginatedResponse(rows, total, page, limit);
}

export async function createVenue(data) {
  const result = await query(
    `INSERT INTO venues (name, building, capacity)
     VALUES (?, ?, ?)`,
    [data.name, data.building || null, data.capacity || null],
  );
  return queryOne('SELECT * FROM venues WHERE id = ?', [result.insertId]);
}

export async function updateVenue(id, data) {
  const venue = await queryOne('SELECT id FROM venues WHERE id = ?', [id]);
  if (!venue) throw new NotFoundError('Venue');

  const fields = [];
  const values = [];

  if (data.name !== undefined) { fields.push('name = ?'); values.push(data.name); }
  if (data.building !== undefined) { fields.push('building = ?'); values.push(data.building); }
  if (data.capacity !== undefined) { fields.push('capacity = ?'); values.push(data.capacity); }

  if (fields.length > 0) {
    values.push(id);
    await query(`UPDATE venues SET ${fields.join(', ')} WHERE id = ?`, values);
  }

  return queryOne('SELECT * FROM venues WHERE id = ?', [id]);
}

export async function deleteVenue(id) {
  const venue = await queryOne('SELECT id FROM venues WHERE id = ?', [id]);
  if (!venue) throw new NotFoundError('Venue');
  await query('DELETE FROM venues WHERE id = ?', [id]);
}

export async function listTimetableEntries(semesterId) {
  let where = '';
  const params = [];

  if (semesterId) {
    where = ' WHERE tt.semester_id = ?';
    params.push(semesterId);
  }

  return query(
    `SELECT tt.*, c.code as course_code, c.title as course_title,
            v.name as venue_name, v.building,
            CONCAT(u.first_name, ' ', u.last_name) as lecturer_name
     FROM timetable_entries tt
     JOIN courses c ON tt.course_id = c.id
     JOIN venues v ON tt.venue_id = v.id
     JOIN users u ON tt.lecturer_id = u.id
     ${where}
     ORDER BY FIELD(tt.day_of_week, 'monday','tuesday','wednesday','thursday','friday','saturday'), tt.start_time`,
    params,
  );
}

export async function createTimetableEntry(data) {
  const course = await queryOne('SELECT id FROM courses WHERE id = ?', [data.courseId]);
  if (!course) throw new NotFoundError('Course');

  const venue = await queryOne('SELECT id FROM venues WHERE id = ?', [data.venueId]);
  if (!venue) throw new NotFoundError('Venue');

  const lecturer = await queryOne('SELECT id FROM users WHERE id = ?', [data.lecturerId]);
  if (!lecturer) throw new NotFoundError('Lecturer');

  const result = await query(
    `INSERT INTO timetable_entries (semester_id, course_id, lecturer_id, venue_id, day_of_week, start_time, end_time, group_name)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [data.semesterId, data.courseId, data.lecturerId, data.venueId, data.dayOfWeek, data.startTime, data.endTime, data.groupName || null],
  );
  return queryOne(
    `SELECT tt.*, c.code as course_code, c.title as course_title,
            v.name as venue_name, v.building,
            CONCAT(u.first_name, ' ', u.last_name) as lecturer_name
     FROM timetable_entries tt
     JOIN courses c ON tt.course_id = c.id
     JOIN venues v ON tt.venue_id = v.id
     JOIN users u ON tt.lecturer_id = u.id
     WHERE tt.id = ?`,
    [result.insertId],
  );
}

export async function updateTimetableEntry(id, data) {
  const entry = await queryOne('SELECT id FROM timetable_entries WHERE id = ?', [id]);
  if (!entry) throw new NotFoundError('Timetable entry');

  const fields = [];
  const values = [];

  if (data.semesterId !== undefined) { fields.push('semester_id = ?'); values.push(data.semesterId); }
  if (data.courseId !== undefined) { fields.push('course_id = ?'); values.push(data.courseId); }
  if (data.lecturerId !== undefined) { fields.push('lecturer_id = ?'); values.push(data.lecturerId); }
  if (data.venueId !== undefined) { fields.push('venue_id = ?'); values.push(data.venueId); }
  if (data.dayOfWeek !== undefined) { fields.push('day_of_week = ?'); values.push(data.dayOfWeek); }
  if (data.startTime !== undefined) { fields.push('start_time = ?'); values.push(data.startTime); }
  if (data.endTime !== undefined) { fields.push('end_time = ?'); values.push(data.endTime); }
  if (data.groupName !== undefined) { fields.push('group_name = ?'); values.push(data.groupName); }
  if (data.isActive !== undefined) { fields.push('is_active = ?'); values.push(data.isActive); }

  if (fields.length > 0) {
    values.push(id);
    await query(`UPDATE timetable_entries SET ${fields.join(', ')} WHERE id = ?`, values);
  }

  return queryOne(
    `SELECT tt.*, c.code as course_code, c.title as course_title,
            v.name as venue_name, v.building,
            CONCAT(u.first_name, ' ', u.last_name) as lecturer_name
     FROM timetable_entries tt
     JOIN courses c ON tt.course_id = c.id
     JOIN venues v ON tt.venue_id = v.id
     JOIN users u ON tt.lecturer_id = u.id
     WHERE tt.id = ?`,
    [id],
  );
}

export async function deleteTimetableEntry(id) {
  const entry = await queryOne('SELECT id FROM timetable_entries WHERE id = ?', [id]);
  if (!entry) throw new NotFoundError('Timetable entry');
  await query('DELETE FROM timetable_entries WHERE id = ?', [id]);
}

export async function listEnrollments(pagination, { courseId, studentId, sessionId, semesterId, status }) {
  const { page, limit, offset } = buildPaginationArgs(pagination);
  let where = 'WHERE 1=1';
  const params = [];

  if (courseId) { where += ' AND e.course_id = ?'; params.push(courseId); }
  if (studentId) { where += ' AND e.student_id = ?'; params.push(studentId); }
  if (sessionId) { where += ' AND e.session_id = ?'; params.push(sessionId); }
  if (semesterId) { where += ' AND e.semester_id = ?'; params.push(semesterId); }
  if (status) { where += ' AND e.status = ?'; params.push(status); }

  const countResult = await query(
    `SELECT COUNT(*) as total FROM enrollments e ${where}`, params,
  );
  const total = countResult[0].total;

  const rows = await query(
    `SELECT e.*, c.code as course_code, c.title as course_title, c.credit_units,
            s.matric_no, u.first_name, u.last_name, u.email
     FROM enrollments e
     JOIN courses c ON e.course_id = c.id
     JOIN students s ON e.student_id = s.id
     JOIN users u ON s.user_id = u.id
     ${where}
     ORDER BY u.last_name ASC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  );

  return paginatedResponse(rows, total, page, limit);
}

export async function createEnrollment(data) {
  const existing = await queryOne(
    'SELECT id FROM enrollments WHERE student_id = ? AND course_id = ? AND session_id = ? AND semester_id = ?',
    [data.studentId, data.courseId, data.sessionId, data.semesterId],
  );
  if (existing) throw new ConflictError('Student already enrolled in this course');

  const result = await query(
    `INSERT INTO enrollments (student_id, course_id, session_id, semester_id, status)
     VALUES (?, ?, ?, ?, 'registered')`,
    [data.studentId, data.courseId, data.sessionId, data.semesterId],
  );

  return queryOne(
    `SELECT e.*, c.code as course_code, c.title as course_title
     FROM enrollments e
     JOIN courses c ON e.course_id = c.id
     WHERE e.id = ?`,
    [result.insertId],
  );
}

export async function approveEnrollment(id) {
  const enrollment = await queryOne('SELECT id FROM enrollments WHERE id = ?', [id]);
  if (!enrollment) throw new NotFoundError('Enrollment');
  await query("UPDATE enrollments SET status = 'approved', approved_at = NOW() WHERE id = ?", [id]);
  return queryOne(
    `SELECT e.*, c.code as course_code, c.title as course_title
     FROM enrollments e JOIN courses c ON e.course_id = c.id WHERE e.id = ?`,
    [id],
  );
}

export async function dropEnrollment(id) {
  const enrollment = await queryOne('SELECT id FROM enrollments WHERE id = ?', [id]);
  if (!enrollment) throw new NotFoundError('Enrollment');
  await query("UPDATE enrollments SET status = 'dropped', dropped_at = NOW() WHERE id = ?", [id]);
}

export async function listCourseMaterials(courseId) {
  return query(
    `SELECT cm.*, CONCAT(u.first_name, ' ', u.last_name) as uploaded_by_name
     FROM course_materials cm
     JOIN users u ON cm.uploaded_by = u.id
     WHERE cm.course_id = ? AND cm.is_active = TRUE
     ORDER BY cm.created_at DESC`,
    [courseId],
  );
}

export async function createCourseMaterial(data) {
  const result = await query(
    `INSERT INTO course_materials (course_id, title, description, file_url, file_type, file_size, uploaded_by)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [data.courseId, data.title, data.description || null, data.fileUrl, data.fileType || null, data.fileSize || null, data.uploadedBy],
  );
  return queryOne(
    `SELECT cm.*, CONCAT(u.first_name, ' ', u.last_name) as uploaded_by_name
     FROM course_materials cm JOIN users u ON cm.uploaded_by = u.id WHERE cm.id = ?`,
    [result.insertId],
  );
}

export async function deleteCourseMaterial(id) {
  const material = await queryOne('SELECT id FROM course_materials WHERE id = ?', [id]);
  if (!material) throw new NotFoundError('Course material');
  await query('UPDATE course_materials SET is_active = FALSE WHERE id = ?', [id]);
}

// Levels (100L-700L) are a small, static reference table — no pagination needed.
export async function listLevels() {
  return query('SELECT id, name, sort FROM levels ORDER BY sort');
}