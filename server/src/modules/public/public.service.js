import { query, queryOne } from '../../config/database.js';

export async function submitContact(data) {
  return { message: 'Thank you for your message. We will get back to you shortly.' };
}

export async function getPublicProgrammes() {
  return query(
    `SELECT p.id, p.code, p.name, p.duration_years, p.description,
            d.name as department_name, d.code as department_code
     FROM programmes p
     JOIN departments d ON p.department_id = d.id
     WHERE p.is_active = TRUE
     ORDER BY d.name, p.name`
  );
}

export async function getPublicProgrammeById(id) {
  const programme = await queryOne(
    `SELECT p.*, d.name as department_name, d.code as department_code
     FROM programmes p
     JOIN departments d ON p.department_id = d.id
     WHERE p.id = ?`,
    [id]
  );
  return programme;
}

export async function getPublicCourses(programmeId, levelId) {
  let where = 'WHERE c.is_active = TRUE';
  const params = [];
  if (programmeId) { where += ' AND c.programme_id = ?'; params.push(programmeId); }
  if (levelId) { where += ' AND c.level_id = ?'; params.push(levelId); }
  return query(
    `SELECT c.id, c.code, c.title, c.credit_units, c.description, c.is_elective,
            l.name as level_name
     FROM courses c
     JOIN levels l ON c.level_id = l.id
     ${where}
     ORDER BY c.code`,
    params
  );
}

export async function getPublicStats() {
  const students = await queryOne('SELECT COUNT(*) as count FROM students WHERE status = "active"');
  const lecturers = await queryOne('SELECT COUNT(*) as count FROM users WHERE role_id = 3 AND is_active = TRUE');
  const courses = await queryOne('SELECT COUNT(*) as count FROM courses WHERE is_active = TRUE');
  const programmes = await queryOne('SELECT COUNT(*) as count FROM programmes WHERE is_active = TRUE');
  return {
    students: students?.count || 0,
    lecturers: lecturers?.count || 0,
    courses: courses?.count || 0,
    programmes: programmes?.count || 0,
  };
}

export async function getPublicDepartments() {
  return query(
    `SELECT d.id, d.code, d.name, d.description,
            (SELECT COUNT(*) FROM programmes p WHERE p.department_id = d.id) as programme_count
     FROM departments d
     WHERE d.is_active = TRUE
     ORDER BY d.name`
  );
}

export async function getPublicAnnouncements() {
  return query(
    `SELECT id, title, content, created_at
     FROM announcements
     WHERE is_active = TRUE AND audience IN ('all', 'students')
     ORDER BY is_pinned DESC, created_at DESC
     LIMIT 10`
  );
}
