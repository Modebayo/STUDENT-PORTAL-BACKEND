import { query, queryOne } from '../../config/database.js';
import { NotFoundError } from '../../middleware/errorHandler.js';
import { paginatedResponse } from '../../utils/helpers.js';

// Schema fixes applied throughout:
//   - No 'lecturers' table; lecturers are users with role_id = 3
//   - No 'academic_sessions' table; use 'sessions'
//   - No 'attendance_records' table; use 'attendance'
//   - No 'semester_results' table; compute from results + enrollments
//   - No deleted_at on students, courses, programmes, departments, payments
//   - results table has no student_id/course_id/semester_id (go via enrollment)
//   - results has total_ca not ca_score
//   - payments has no deleted_at, no description

export async function getDashboardStats() {
  const [userCount] = await query('SELECT COUNT(*) as total FROM users WHERE deleted_at IS NULL');
  const [studentCount] = await query('SELECT COUNT(*) as total FROM students');
  const [lecturerCount] = await query("SELECT COUNT(*) as total FROM users WHERE role_id = 3 AND is_active = TRUE AND deleted_at IS NULL");
  const [courseCount] = await query('SELECT COUNT(*) as total FROM courses WHERE is_active = TRUE');
  const [activeSessions] = await query('SELECT COUNT(*) as total FROM sessions WHERE is_current = TRUE');

  const recentRegistrations = await query(
    `SELECT DATE(created_at) as date, COUNT(*) as count
     FROM users WHERE deleted_at IS NULL AND created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
     GROUP BY DATE(created_at) ORDER BY date`,
  );

  return {
    totalUsers: userCount.total,
    totalStudents: studentCount.total,
    totalLecturers: lecturerCount.total,
    totalCourses: courseCount.total,
    activeSessions: activeSessions.total,
    recentRegistrations,
  };
}

export async function getStudentDashboardStats(studentId) {
  const student = await queryOne(
    `SELECT s.id, s.matric_no, s.status,
            u.first_name, u.last_name, u.email, u.avatar_url,
            p.name as programme_name, p.code as programme_code,
            l.name as current_level
     FROM students s
     JOIN users u ON s.user_id = u.id
     LEFT JOIN programmes p ON s.programme_id = p.id
     LEFT JOIN levels l ON s.current_level_id = l.id
     WHERE s.id = ?`,
    [studentId],
  );
  if (!student) throw new NotFoundError('Student');

  const enrolledCoursesRow = await queryOne(
    `SELECT COUNT(*) as total FROM enrollments
     WHERE student_id = ? AND status IN ('registered', 'approved')`,
    [studentId],
  );

  // attendance table: enrollment_id, status — join to enrollments for student_id
  const attendanceResult = await queryOne(
    `SELECT
       ROUND(SUM(CASE WHEN a.status = 'present' THEN 1 ELSE 0 END) / NULLIF(COUNT(*), 0) * 100, 1) as percentage
     FROM attendance a
     JOIN enrollments e ON a.enrollment_id = e.id
     WHERE e.student_id = ?`,
    [studentId],
  );

  // Compute GPA from results + enrollments (no semester_results table)
  const gpaResult = await queryOne(
    `SELECT ROUND(
       COALESCE(SUM(r.grade_point * c.credit_units), 0) /
       NULLIF(SUM(c.credit_units), 0)
     , 2) as current_gpa
     FROM results r
     JOIN enrollments e ON r.enrollment_id = e.id
     JOIN courses c ON e.course_id = c.id
     WHERE e.student_id = ? AND r.status = 'approved'`,
    [studentId],
  );

  const feeStatus = await queryOne(
    `SELECT
       COUNT(*) as total_invoices,
       SUM(CASE WHEN status = 'paid' THEN 1 ELSE 0 END) as paid_invoices,
       SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_invoices,
       SUM(CASE WHEN status = 'overdue' THEN 1 ELSE 0 END) as overdue_invoices,
       COALESCE(SUM(total_amount), 0) as total_amount,
       COALESCE(SUM(paid_amount), 0) as total_paid,
       COALESCE(SUM(balance), 0) as total_balance
     FROM fee_invoices WHERE student_id = ?`,
    [studentId],
  );

  const currentCourses = await query(
    `SELECT c.id, c.code, c.title, c.credit_units, c.is_elective,
            e.status as enrollment_status,
            COALESCE(r.total_score, 0) as total_score,
            r.grade, r.grade_point
     FROM enrollments e
     JOIN courses c ON e.course_id = c.id
     LEFT JOIN results r ON r.enrollment_id = e.id
     WHERE e.student_id = ? AND e.status IN ('registered', 'approved')
     ORDER BY c.code`,
    [studentId],
  );

  // Most recent published results across all semesters, newest first.
  const recentResults = await query(
    `SELECT r.id, c.code as course_code, c.title as course_title,
            r.total_score, r.grade, r.grade_point
     FROM results r
     JOIN enrollments e ON r.enrollment_id = e.id
     JOIN courses c ON e.course_id = c.id
     WHERE e.student_id = ? AND r.status = 'approved'
     ORDER BY r.approved_at DESC, r.updated_at DESC
     LIMIT 10`,
    [studentId],
  );

  // Timetable entries for today's weekday, restricted to the courses this student is enrolled in.
  const dayOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'][
    new Date().getDay()
  ];
  const todayTimetable = dayOfWeek === 'sunday'
    ? []
    : await query(
      `SELECT tt.id, tt.day_of_week, c.code as course_code, c.title as course_title,
              tt.start_time, tt.end_time,
              v.name as venue_name, v.building,
              CONCAT(u.first_name, ' ', u.last_name) as lecturer_name
       FROM timetable_entries tt
       JOIN course_lecturers cl ON tt.course_id = cl.course_id AND tt.lecturer_id = cl.user_id
       JOIN courses c ON tt.course_id = c.id
       JOIN venues v ON tt.venue_id = v.id
       JOIN users u ON tt.lecturer_id = u.id
       JOIN enrollments e ON e.course_id = tt.course_id AND e.student_id = ?
       WHERE tt.day_of_week = ? AND tt.is_active = TRUE
         AND e.status IN ('registered', 'approved')
       ORDER BY tt.start_time`,
      [studentId, dayOfWeek],
    );

  // Recent notifications for the student's user account.
  const notifications = await query(
    `SELECT n.id, n.title, n.message, n.type, n.is_read, n.created_at
     FROM notifications n
     JOIN students s ON s.user_id = n.user_id
     WHERE s.id = ?
     ORDER BY n.created_at DESC
     LIMIT 10`,
    [studentId],
  );

  return {
    profile: student,
    stats: {
      coursesEnrolled: Number(enrolledCoursesRow.total) || 0,
      attendancePercentage: Number(attendanceResult.percentage) || 0,
      currentGpa: Number(gpaResult.current_gpa) || 0,
      pendingFees: Number(feeStatus.total_balance) || 0,
    },
    courses: currentCourses,
    recentResults,
    todayTimetable,
    notifications,
    // Legacy keys kept for any other existing consumers of this function.
    enrolledCourses: enrolledCoursesRow.total,
    attendancePercentage: attendanceResult.percentage || 0,
    currentGPA: gpaResult.current_gpa || 0,
    feeStatus,
    currentCourses,
  };
}

export async function getLecturerDashboardStats(lecturerId, semesterId) {
  // lecturers are just users with role_id = 3; lecturerId here is the user_id
  const lecturer = await queryOne(
    `SELECT u.id, u.first_name, u.last_name, u.email, u.avatar_url
     FROM users u
     WHERE u.id = ? AND u.role_id = 3`,
    [lecturerId],
  );
  if (!lecturer) throw new NotFoundError('Lecturer');

  let semesterFilter = '';
  const params = [lecturerId];
  if (semesterId) {
    semesterFilter = ' AND cl.semester_id = ?';
    params.push(semesterId);
  }

  const coursesTaught = await queryOne(
    `SELECT COUNT(DISTINCT cl.course_id) as total
     FROM course_lecturers cl
     WHERE cl.user_id = ?${semesterFilter}`,
    params,
  );

  const studentsResult = await queryOne(
    `SELECT COUNT(DISTINCT e.student_id) as total
     FROM enrollments e
     JOIN course_lecturers cl ON e.course_id = cl.course_id
     WHERE cl.user_id = ? AND e.status IN ('registered', 'approved')${semesterFilter}`,
    params,
  );

  const pendingGrading = await queryOne(
    `SELECT COUNT(*) as total
     FROM enrollments e
     JOIN course_lecturers cl ON e.course_id = cl.course_id
     LEFT JOIN results r ON r.enrollment_id = e.id
     WHERE cl.user_id = ? AND e.status IN ('registered', 'approved')
       AND r.id IS NULL${semesterFilter}`,
    params,
  );

  // Overall attendance rate across all of this lecturer's courses/sessions.
  const attendanceResult = await queryOne(
    `SELECT ROUND(
       SUM(CASE WHEN a.status = 'present' THEN 1 ELSE 0 END) / NULLIF(COUNT(*), 0) * 100
     , 1) as percentage
     FROM attendance a
     JOIN enrollments e ON a.enrollment_id = e.id
     JOIN course_lecturers cl ON e.course_id = cl.course_id AND cl.session_id = a.session_id AND cl.semester_id = a.semester_id
     WHERE cl.user_id = ?${semesterFilter}`,
    params,
  );

  // Per-course breakdown: enrolled student count + pending-grading count for each course.
  const courses = await query(
    `SELECT c.id, c.code, c.title, c.credit_units,
            cl.semester_id, s.name as semester_name,
            COUNT(DISTINCT e.id) as enrolled_students,
            SUM(CASE WHEN e.status IN ('registered', 'approved') AND r.id IS NULL THEN 1 ELSE 0 END) as pending_grading
     FROM course_lecturers cl
     JOIN courses c ON cl.course_id = c.id
     JOIN semesters s ON cl.semester_id = s.id
     LEFT JOIN enrollments e ON e.course_id = c.id AND e.status IN ('registered', 'approved')
     LEFT JOIN results r ON r.enrollment_id = e.id
     WHERE cl.user_id = ?${semesterFilter}
     GROUP BY c.id, c.code, c.title, c.credit_units, cl.semester_id, s.name
     ORDER BY c.code`,
    params,
  );

  // Recent notifications for this lecturer's user account.
  const notifications = await query(
    `SELECT id, title, message, type, is_read, created_at
     FROM notifications
     WHERE user_id = ?
     ORDER BY created_at DESC
     LIMIT 10`,
    [lecturerId],
  );

  return {
    profile: lecturer,
    stats: {
      totalCourses: Number(coursesTaught.total) || 0,
      totalStudents: Number(studentsResult.total) || 0,
      pendingGrading: Number(pendingGrading.total) || 0,
      averageAttendance: Number(attendanceResult.percentage) || 0,
    },
    courses: courses.map((c) => ({
      ...c,
      enrolled_students: Number(c.enrolled_students) || 0,
      pending_grading: Number(c.pending_grading) || 0,
    })),
    notifications,
    // Legacy keys kept for any other existing consumers of this function.
    coursesTaught: coursesTaught.total,
    totalStudents: studentsResult.total,
    pendingGrading: pendingGrading.total,
  };
}

export async function getAdminDashboardStats() {
  const totalUsers = await queryOne('SELECT COUNT(*) as total FROM users WHERE deleted_at IS NULL');
  const activeUsers = await queryOne('SELECT COUNT(*) as total FROM users WHERE deleted_at IS NULL AND is_active = TRUE');
  const totalStudents = await queryOne('SELECT COUNT(*) as total FROM students');
  const totalLecturers = await queryOne("SELECT COUNT(*) as total FROM users WHERE role_id = 3 AND is_active = TRUE AND deleted_at IS NULL");
  const totalCourses = await queryOne('SELECT COUNT(*) as total FROM courses WHERE is_active = TRUE');
  const totalProgrammes = await queryOne('SELECT COUNT(*) as total FROM programmes');
  const totalDepartments = await queryOne('SELECT COUNT(*) as total FROM departments');

  const enrollmentStats = await query(
    `SELECT e.status, COUNT(*) as count
     FROM enrollments e GROUP BY e.status`,
  );

  // Enrollment counts grouped by programme, for the admin "Enrollments by Programme" chart.
  const enrollmentsByProgrammeRaw = await query(
    `SELECT p.name as programme, COUNT(e.id) as count
     FROM programmes p
     LEFT JOIN students s ON s.programme_id = p.id
     LEFT JOIN enrollments e ON e.student_id = s.id AND e.status IN ('registered', 'approved')
     GROUP BY p.id, p.name
     ORDER BY count DESC`,
  );

  const paymentStats = await queryOne(
    `SELECT
       COALESCE(SUM(CASE WHEN p.status = 'verified' THEN p.amount ELSE 0 END), 0) as total_collected,
       COALESCE(SUM(CASE WHEN p.status = 'pending' THEN p.amount ELSE 0 END), 0) as pending_collections,
       COUNT(DISTINCT p.id) as total_transactions
     FROM payments p`,
  );

  // Revenue for the current session only (used as "Session Revenue" stat).
  const sessionRevenue = await queryOne(
    `SELECT COALESCE(SUM(p.amount), 0) as total
     FROM payments p
     JOIN fee_invoices fi ON p.invoice_id = fi.id
     JOIN sessions sess ON fi.session_id = sess.id
     WHERE p.status = 'verified' AND sess.is_current = TRUE`,
  );

  const revenueByMonth = await query(
    `SELECT DATE_FORMAT(p.payment_date, '%Y-%m') as month,
            COALESCE(SUM(p.amount), 0) as revenue
     FROM payments p
     WHERE p.status = 'verified' AND p.payment_date >= DATE_SUB(NOW(), INTERVAL 12 MONTH)
     GROUP BY DATE_FORMAT(p.payment_date, '%Y-%m')
     ORDER BY month`,
  );

  const recentEnrollments = await query(
    `SELECT e.id, e.registered_at, e.status,
            c.code as course_code, c.title as course_title,
            CONCAT(u.first_name, ' ', u.last_name) as student_name,
            s.matric_no
     FROM enrollments e
     JOIN courses c ON e.course_id = c.id
     JOIN students s ON e.student_id = s.id
     JOIN users u ON s.user_id = u.id
     ORDER BY e.registered_at DESC
     LIMIT 10`,
  );

  // Most recently registered users across all roles, for the admin "Recent Users" table.
  const recentUsers = await query(
    `SELECT u.id, u.first_name, u.last_name, u.email, r.name as role,
            u.is_active, u.created_at
     FROM users u
     JOIN roles r ON u.role_id = r.id
     WHERE u.deleted_at IS NULL
     ORDER BY u.created_at DESC
     LIMIT 10`,
  );

  const recentPayments = await query(
    `SELECT p.id, fi.invoice_no, p.amount, p.payment_date, p.status,
            CONCAT(u.first_name, ' ', u.last_name) as student_name
     FROM payments p
     JOIN fee_invoices fi ON p.invoice_id = fi.id
     JOIN students s ON fi.student_id = s.id
     JOIN users u ON s.user_id = u.id
     ORDER BY p.created_at DESC
     LIMIT 10`,
  );

  return {
    stats: {
      totalStudents: Number(totalStudents.total) || 0,
      totalLecturers: Number(totalLecturers.total) || 0,
      totalCourses: Number(totalCourses.total) || 0,
      sessionRevenue: Number(sessionRevenue.total) || 0,
    },
    enrollmentsByProgramme: enrollmentsByProgrammeRaw.map((row) => ({
      programme: row.programme,
      count: Number(row.count) || 0,
    })),
    recentUsers,
    recentPayments: recentPayments.map((p) => ({ ...p, amount: Number(p.amount) || 0 })),
    // Legacy keys kept for any other existing consumers of this function.
    users: {
      total: totalUsers.total,
      active: activeUsers.total,
      students: totalStudents.total,
      lecturers: totalLecturers.total,
    },
    academics: {
      courses: totalCourses.total,
      programmes: totalProgrammes.total,
      departments: totalDepartments.total,
      enrollmentStats,
    },
    finance: {
      totalCollected: paymentStats.total_collected,
      pendingCollections: paymentStats.pending_collections,
      totalTransactions: paymentStats.total_transactions,
      revenueByMonth,
    },
    recentEnrollments,
  };
}

export async function exportStudentsCSV({ programmeId, levelId, status }) {
  // students has no deleted_at; filter only by existing columns
  let where = 'WHERE 1=1';
  const params = [];

  if (programmeId) { where += ' AND s.programme_id = ?'; params.push(programmeId); }
  if (levelId) { where += ' AND s.current_level_id = ?'; params.push(levelId); }
  if (status) { where += ' AND s.status = ?'; params.push(status); }

  const students = await query(
    `SELECT s.matric_no,
            u.first_name, u.last_name, u.other_names, u.email, u.phone, u.gender,
            u.date_of_birth, u.address,
            p.name as programme, p.code as programme_code,
            l.name as current_level,
            s.session_of_entry, s.status,
            u.is_active, u.is_verified
     FROM students s
     JOIN users u ON s.user_id = u.id
     LEFT JOIN programmes p ON s.programme_id = p.id
     LEFT JOIN levels l ON s.current_level_id = l.id
     ${where}
     ORDER BY u.last_name, u.first_name`,
    params,
  );

  const headers = [
    'Matric No', 'First Name', 'Last Name', 'Other Names', 'Email', 'Phone',
    'Gender', 'Date of Birth', 'Address', 'Programme', 'Programme Code',
    'Current Level', 'Session of Entry', 'Status', 'Is Active', 'Is Verified',
  ];

  const rows = students.map((s) => [
    s.matric_no,
    s.first_name,
    s.last_name,
    s.other_names || '',
    s.email,
    s.phone || '',
    s.gender || '',
    s.date_of_birth ? new Date(s.date_of_birth).toISOString().split('T')[0] : '',
    s.address || '',
    s.programme || '',
    s.programme_code || '',
    s.current_level || '',
    s.session_of_entry,
    s.status,
    s.is_active ? 'Yes' : 'No',
    s.is_verified ? 'Yes' : 'No',
  ]);

  return { headers, rows };
}

export async function exportResultsCSV(courseId, semesterId) {
  const course = await queryOne(
    'SELECT id, code, title, credit_units FROM courses WHERE id = ?',
    [courseId],
  );
  if (!course) throw new NotFoundError('Course');

  // results has total_ca not ca_score; access via enrollment
  const results = await query(
    `SELECT s.matric_no,
            CONCAT(u.last_name, ', ', u.first_name) as student_name,
            e.id as enrollment_id,
            COALESCE(r.total_ca, 0) as ca_score,
            COALESCE(r.exam_score, 0) as exam_score,
            COALESCE(r.total_score, 0) as total_score,
            r.grade, r.grade_point, r.status as result_status
     FROM enrollments e
     JOIN students s ON e.student_id = s.id
     JOIN users u ON s.user_id = u.id
     LEFT JOIN results r ON r.enrollment_id = e.id
     WHERE e.course_id = ? AND e.semester_id = ? AND e.status IN ('registered', 'approved')
     ORDER BY u.last_name, u.first_name`,
    [courseId, semesterId],
  );

  const headers = [
    'Matric No', 'Student Name', 'CA Score', 'Exam Score',
    'Total Score', 'Grade', 'Grade Point', 'Status',
  ];

  const rows = results.map((r) => [
    r.matric_no,
    r.student_name,
    r.ca_score,
    r.exam_score,
    r.total_score,
    r.grade || '',
    r.grade_point ?? '',
    r.result_status || 'pending',
  ]);

  return {
    courseInfo: { code: course.code, title: course.title, creditUnits: course.credit_units },
    headers,
    rows,
  };
}

export async function exportPaymentsCSV({ startDate, endDate }) {
  // payments has no deleted_at or description
  let where = 'WHERE 1=1';
  const params = [];

  if (startDate) { where += ' AND p.payment_date >= ?'; params.push(startDate); }
  if (endDate) { where += ' AND p.payment_date <= ?'; params.push(endDate); }

  const payments = await query(
    `SELECT p.receipt_no, p.reference_no, p.amount, p.payment_date, p.payment_method,
            p.status, p.notes,
            CONCAT(u.first_name, ' ', u.last_name) as student_name,
            s.matric_no,
            fi.invoice_no
     FROM payments p
     JOIN fee_invoices fi ON p.invoice_id = fi.id
     JOIN students s ON fi.student_id = s.id
     JOIN users u ON s.user_id = u.id
     ${where}
     ORDER BY p.payment_date DESC`,
    params,
  );

  const headers = [
    'Receipt No', 'Reference No', 'Amount', 'Payment Date', 'Payment Method',
    'Status', 'Notes', 'Student Name', 'Matric No', 'Invoice No',
  ];

  const rows = payments.map((p) => [
    p.receipt_no,
    p.reference_no || '',
    parseFloat(p.amount).toFixed(2),
    p.payment_date ? new Date(p.payment_date).toISOString().split('T')[0] : '',
    p.payment_method,
    p.status,
    p.notes || '',
    p.student_name,
    p.matric_no,
    p.invoice_no,
  ]);

  return { headers, rows };
}

export async function getSystemAuditLogs({ page, limit, offset, sortBy, sortOrder }, { userId, action, entityType, startDate, endDate }) {
  let where = 'WHERE 1=1';
  const params = [];

  if (userId) { where += ' AND al.user_id = ?'; params.push(userId); }
  if (action) { where += ' AND al.action = ?'; params.push(action); }
  if (entityType) { where += ' AND al.entity_type = ?'; params.push(entityType); }
  if (startDate) { where += ' AND al.created_at >= ?'; params.push(startDate); }
  if (endDate) { where += ' AND al.created_at <= ?'; params.push(endDate); }

  const countResult = await query(
    `SELECT COUNT(*) as total FROM audit_logs al ${where}`, params,
  );
  const total = countResult[0].total;

  const rows = await query(
    `SELECT al.*,
            CONCAT(u.first_name, ' ', u.last_name) as user_name,
            u.email as user_email
     FROM audit_logs al
     LEFT JOIN users u ON al.user_id = u.id
     ${where}
     ORDER BY al.${['created_at', 'action', 'entity_type'].includes(sortBy) ? sortBy : 'created_at'} ${sortOrder}
     LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  );

  return paginatedResponse(rows, total, page, limit);
}