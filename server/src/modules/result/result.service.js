import { query, queryOne, transaction } from '../../config/database.js';
import { NotFoundError, ValidationError } from '../../middleware/errorHandler.js';
import { paginatedResponse } from '../../utils/helpers.js';

// Schema reference:
//   scores: id, assessment_id, enrollment_id, score, graded_by, graded_at, last_modified
//   assessments: id, course_id, semester_id, title, type, max_score, weight_percent, scheduled_date, created_by
//   results: id, enrollment_id, total_ca, exam_score, total_score, grade, grade_point, credit_units, gpq,
//            status, submitted_by, approved_by, submitted_at, approved_at, remarks
//   sessions (not academic_sessions)

export async function computeGrade(score) {
  const grade = await queryOne(
    `SELECT * FROM grade_definitions
     WHERE ? BETWEEN min_score AND max_score
     LIMIT 1`,
    [score],
  );
  if (!grade) {
    return { grade: 'F', gradePoint: 0 };
  }
  return { grade: grade.grade, gradePoint: grade.grade_point };
}

export async function listResults(pagination, { courseId, semesterId, studentId, status } = {}) {
  const page = Math.max(1, parseInt(pagination.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(pagination.limit, 10) || 20));
  const offset = (page - 1) * limit;

  // results only has enrollment_id; filter on course/semester/student via enrollment join
  let where = 'WHERE 1=1';
  const params = [];

  if (courseId) { where += ' AND e.course_id = ?'; params.push(courseId); }
  if (semesterId) { where += ' AND e.semester_id = ?'; params.push(semesterId); }
  if (studentId) { where += ' AND e.student_id = ?'; params.push(studentId); }
  if (status) { where += ' AND r.status = ?'; params.push(status); }

  const countResult = await query(
    `SELECT COUNT(*) as total FROM results r
     JOIN enrollments e ON r.enrollment_id = e.id
     ${where}`,
    params,
  );
  const total = countResult[0].total;

  const rows = await query(
    `SELECT r.id, r.enrollment_id, r.total_ca, r.exam_score, r.total_score,
            r.grade, r.grade_point, r.credit_units, r.gpq, r.status,
            r.submitted_at, r.approved_at, r.remarks, r.created_at, r.updated_at,
            c.code as course_code, c.title as course_title, c.credit_units as course_credit_units,
            CONCAT(u.first_name, ' ', u.last_name) as student_name,
            s.matric_no
     FROM results r
     JOIN enrollments e ON r.enrollment_id = e.id
     JOIN courses c ON e.course_id = c.id
     JOIN students s ON e.student_id = s.id
     JOIN users u ON s.user_id = u.id
     ${where}
     ORDER BY r.created_at DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  );

  return paginatedResponse(rows, total, page, limit);
}

export async function getResultById(id) {
  const result = await queryOne(
    `SELECT r.id, r.enrollment_id, r.total_ca, r.exam_score, r.total_score,
            r.grade, r.grade_point, r.credit_units, r.gpq, r.status,
            r.submitted_at, r.approved_at, r.remarks,
            c.code as course_code, c.title as course_title, c.credit_units as course_credit_units,
            CONCAT(u.first_name, ' ', u.last_name) as student_name,
            s.matric_no
     FROM results r
     JOIN enrollments e ON r.enrollment_id = e.id
     JOIN courses c ON e.course_id = c.id
     JOIN students s ON e.student_id = s.id
     JOIN users u ON s.user_id = u.id
     WHERE r.id = ?`,
    [id],
  );
  if (!result) throw new NotFoundError('Result');
  return result;
}

export async function enterOrUpdateScore(assessmentId, enrollmentId, score, gradedBy) {
  const assessment = await queryOne('SELECT * FROM assessments WHERE id = ?', [assessmentId]);
  if (!assessment) throw new NotFoundError('Assessment');

  const enrollment = await queryOne('SELECT * FROM enrollments WHERE id = ?', [enrollmentId]);
  if (!enrollment) throw new NotFoundError('Enrollment');

  if (score < 0 || score > assessment.max_score) {
    throw new ValidationError(`Score must be between 0 and ${assessment.max_score}`);
  }

  // scores table: assessment_id, enrollment_id, score, graded_by, graded_at
  const existing = await queryOne(
    'SELECT id FROM scores WHERE assessment_id = ? AND enrollment_id = ?',
    [assessmentId, enrollmentId],
  );

  if (existing) {
    await query(
      `UPDATE scores SET score = ?, graded_by = ?, graded_at = NOW()
       WHERE id = ?`,
      [score, gradedBy, existing.id],
    );
  } else {
    await query(
      `INSERT INTO scores (assessment_id, enrollment_id, score, graded_by)
       VALUES (?, ?, ?, ?)`,
      [assessmentId, enrollmentId, score, gradedBy],
    );
  }

  // Recalculate total score as weighted sum
  const scoreRows = await query(
    `SELECT sc.score, a.weight_percent, a.max_score
     FROM scores sc
     JOIN assessments a ON sc.assessment_id = a.id
     WHERE sc.enrollment_id = ? AND a.course_id = ?`,
    [enrollmentId, enrollment.course_id],
  );

  let totalScore = 0;
  for (const row of scoreRows) {
    const weighted = (row.score / row.max_score) * row.weight_percent;
    totalScore += weighted;
  }
  totalScore = Math.round(totalScore * 100) / 100;

  const { grade, gradePoint } = await computeGrade(totalScore);

  // results table: enrollment_id, total_score, grade, grade_point, status
  const resultExisting = await queryOne(
    'SELECT id FROM results WHERE enrollment_id = ?',
    [enrollmentId],
  );

  if (resultExisting) {
    await query(
      `UPDATE results SET total_score = ?, grade = ?, grade_point = ? WHERE id = ?`,
      [totalScore, grade, gradePoint, resultExisting.id],
    );
  } else {
    await query(
      `INSERT INTO results (enrollment_id, total_score, grade, grade_point, status)
       VALUES (?, ?, ?, ?, 'draft')`,
      [enrollmentId, totalScore, grade, gradePoint],
    );
  }

  return { totalScore, grade, gradePoint };
}

export async function submitResults(courseId, semesterId, lecturerId) {
  return transaction(async (conn) => {
    // Get results via enrollments (results has no course_id/semester_id columns)
    const pending = await conn.execute(
      `SELECT r.id
       FROM results r
       JOIN enrollments e ON r.enrollment_id = e.id
       WHERE e.course_id = ? AND e.semester_id = ? AND r.status = 'draft'`,
      [courseId, semesterId],
    );

    if (pending[0].length === 0) {
      throw new ValidationError('No draft results to submit');
    }

    const ids = pending[0].map((r) => r.id);
    const placeholders = ids.map(() => '?').join(',');

    await conn.execute(
      `UPDATE results SET status = 'submitted', submitted_at = NOW(), submitted_by = ?
       WHERE id IN (${placeholders})`,
      [lecturerId, ...ids],
    );

    return { submittedCount: ids.length };
  });
}

export async function approveResult(resultId, adminId, comments) {
  const result = await queryOne('SELECT * FROM results WHERE id = ?', [resultId]);
  if (!result) throw new NotFoundError('Result');

  return transaction(async (conn) => {
    const status = comments?.toLowerCase() === 'reject' ? 'rejected' : 'approved';

    // results table has: status, approved_by, approved_at, remarks (no approval_comment column)
    await conn.execute(
      `UPDATE results SET status = ?, approved_by = ?, approved_at = NOW(), remarks = ?
       WHERE id = ?`,
      [status, adminId, comments || null, resultId],
    );

    return queryOne(
      `SELECT r.*, c.code as course_code, c.title as course_title,
              CONCAT(u.first_name, ' ', u.last_name) as student_name
       FROM results r
       JOIN enrollments e ON r.enrollment_id = e.id
       JOIN courses c ON e.course_id = c.id
       JOIN students s ON e.student_id = s.id
       JOIN users u ON s.user_id = u.id
       WHERE r.id = ?`,
      [resultId],
    );
  });
}

export async function generateTranscript(studentId) {
  const student = await queryOne(
    `SELECT s.*, u.first_name, u.last_name, u.email,
            p.name as programme_name, p.code as programme_code
     FROM students s
     JOIN users u ON s.user_id = u.id
     JOIN programmes p ON s.programme_id = p.id
     WHERE s.id = ?`,
    [studentId],
  );
  if (!student) throw new NotFoundError('Student');

  // Use sessions (not academic_sessions); access student/semester via enrollment
  const semesters = await query(
    `SELECT DISTINCT sem.id as semester_id, sem.name as semester_name,
            sess.id as session_id, sess.name as session_name
     FROM results r
     JOIN enrollments e ON r.enrollment_id = e.id
     JOIN semesters sem ON e.semester_id = sem.id
     JOIN sessions sess ON sem.session_id = sess.id
     WHERE e.student_id = ? AND r.status = 'approved'
     ORDER BY sess.start_date, sem.id`,
    [studentId],
  );

  const semesterResults = [];

  for (const sem of semesters) {
    const courses = await query(
      `SELECT c.code, c.title, c.credit_units,
              r.total_score, r.grade, r.grade_point
       FROM results r
       JOIN enrollments e ON r.enrollment_id = e.id
       JOIN courses c ON e.course_id = c.id
       WHERE e.student_id = ? AND e.semester_id = ? AND r.status = 'approved'
       ORDER BY c.code`,
      [studentId, sem.semester_id],
    );

    let totalGradePoints = 0;
    let totalCreditUnits = 0;

    for (const c of courses) {
      totalGradePoints += c.grade_point * c.credit_units;
      totalCreditUnits += c.credit_units;
    }

    const gpa = totalCreditUnits > 0
      ? Math.round((totalGradePoints / totalCreditUnits) * 100) / 100
      : 0;

    semesterResults.push({
      semesterId: sem.semester_id,
      semester: sem.semester_name,
      session: sem.session_name,
      courses,
      totalCreditUnits,
      totalGradePoints,
      gpa,
    });
  }

  let cumulativeGradePoints = 0;
  let cumulativeCredits = 0;

  for (const sem of semesterResults) {
    cumulativeGradePoints += sem.totalGradePoints;
    cumulativeCredits += sem.totalCreditUnits;
  }

  const cgpa = cumulativeCredits > 0
    ? Math.round((cumulativeGradePoints / cumulativeCredits) * 100) / 100
    : 0;

  return {
    student: {
      id: student.id,
      name: `${student.first_name} ${student.last_name}`,
      email: student.email,
      matricNo: student.matric_no,
      programme: student.programme_name,
      programmeCode: student.programme_code,
    },
    semesters: semesterResults,
    cumulative: {
      totalCreditUnits: cumulativeCredits,
      totalGradePoints: cumulativeGradePoints,
      cgpa,
    },
  };
}

export async function generateResultSlip(enrollmentId) {
  // Use sessions (not academic_sessions)
  const enrollment = await queryOne(
    `SELECT e.*, c.code as course_code, c.title as course_title, c.credit_units,
            sem.name as semester_name, sess.name as session_name,
            CONCAT(u.first_name, ' ', u.last_name) as student_name,
            st.matric_no, p.name as programme_name
     FROM enrollments e
     JOIN courses c ON e.course_id = c.id
     JOIN semesters sem ON e.semester_id = sem.id
     JOIN sessions sess ON sem.session_id = sess.id
     JOIN students st ON e.student_id = st.id
     JOIN users u ON st.user_id = u.id
     JOIN programmes p ON st.programme_id = p.id
     WHERE e.id = ?`,
    [enrollmentId],
  );
  if (!enrollment) throw new NotFoundError('Enrollment');

  // scores table (not result_details); use weight_percent (not weight)
  const assessments = await query(
    `SELECT a.title, a.type, a.max_score, a.weight_percent,
            COALESCE(sc.score, 0) as score
     FROM assessments a
     LEFT JOIN scores sc ON sc.assessment_id = a.id AND sc.enrollment_id = ?
     WHERE a.course_id = ? AND a.semester_id = ?
     ORDER BY a.type, a.title`,
    [enrollmentId, enrollment.course_id, enrollment.semester_id],
  );

  const result = await queryOne(
    `SELECT * FROM results WHERE enrollment_id = ?`,
    [enrollmentId],
  );

  return {
    enrollment: {
      id: enrollment.id,
      studentName: enrollment.student_name,
      matricNo: enrollment.matric_no,
      programme: enrollment.programme_name,
      course: enrollment.course_title,
      courseCode: enrollment.course_code,
      creditUnits: enrollment.credit_units,
      semester: enrollment.semester_name,
      session: enrollment.session_name,
    },
    assessments,
    result: result || null,
  };
}

export async function getAssessments(courseId, semesterId) {
  let where = '';
  const params = [];

  if (courseId) {
    where += ' WHERE course_id = ?';
    params.push(courseId);
  }
  if (semesterId) {
    where += where ? ' AND' : ' WHERE';
    where += ' semester_id = ?';
    params.push(semesterId);
  }

  return query(
    `SELECT * FROM assessments${where} ORDER BY type, title`,
    params,
  );
}

export async function createAssessment(data) {
  const course = await queryOne('SELECT id FROM courses WHERE id = ?', [data.courseId]);
  if (!course) throw new NotFoundError('Course');

  const semester = await queryOne('SELECT id FROM semesters WHERE id = ?', [data.semesterId]);
  if (!semester) throw new NotFoundError('Semester');

  // column is weight_percent not weight; also needs created_by
  const result = await query(
    `INSERT INTO assessments (course_id, semester_id, title, type, max_score, weight_percent, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [data.courseId, data.semesterId, data.title, data.type, data.maxScore,
     data.weightPercent ?? data.weight, data.createdBy || 1],
  );

  return queryOne('SELECT * FROM assessments WHERE id = ?', [result.insertId]);
}

export async function updateAssessment(id, data) {
  const assessment = await queryOne('SELECT id FROM assessments WHERE id = ?', [id]);
  if (!assessment) throw new NotFoundError('Assessment');

  const fields = [];
  const values = [];

  if (data.title !== undefined) { fields.push('title = ?'); values.push(data.title); }
  if (data.type !== undefined) { fields.push('type = ?'); values.push(data.type); }
  if (data.maxScore !== undefined) { fields.push('max_score = ?'); values.push(data.maxScore); }
  // accept either weightPercent or weight from the caller
  const wp = data.weightPercent ?? data.weight;
  if (wp !== undefined) { fields.push('weight_percent = ?'); values.push(wp); }
  if (data.courseId !== undefined) { fields.push('course_id = ?'); values.push(data.courseId); }
  if (data.semesterId !== undefined) { fields.push('semester_id = ?'); values.push(data.semesterId); }

  if (fields.length > 0) {
    values.push(id);
    await query(`UPDATE assessments SET ${fields.join(', ')} WHERE id = ?`, values);
  }

  return queryOne('SELECT * FROM assessments WHERE id = ?', [id]);
}

export async function deleteAssessment(id) {
  const assessment = await queryOne('SELECT id FROM assessments WHERE id = ?', [id]);
  if (!assessment) throw new NotFoundError('Assessment');
  // scores table (not result_details)
  await query('DELETE FROM scores WHERE assessment_id = ?', [id]);
  await query('DELETE FROM assessments WHERE id = ?', [id]);
}

export async function getGradeDefinitions() {
  return query('SELECT * FROM grade_definitions ORDER BY min_score DESC');
}
