-- ============================================================
-- ENTERPRISE STUDENT PORTAL - MySQL Schema
-- Version: 2.0.0
-- Engine: InnoDB, Charset: utf8mb4
-- ============================================================

CREATE DATABASE IF NOT EXISTS school_portal
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE school_portal;

-- ============================================================
-- 1. SYSTEM & CONFIGURATION
-- ============================================================

CREATE TABLE system_settings (
  id            INT PRIMARY KEY AUTO_INCREMENT,
  setting_key   VARCHAR(100) NOT NULL UNIQUE,
  setting_value TEXT NOT NULL,
  description   VARCHAR(255),
  updated_by    INT,
  updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE audit_logs (
  id          BIGINT PRIMARY KEY AUTO_INCREMENT,
  user_id     INT,
  action      VARCHAR(100) NOT NULL,
  entity_type VARCHAR(50),
  entity_id   INT,
  old_values  JSON,
  new_values  JSON,
  ip_address  VARCHAR(45),
  user_agent  VARCHAR(500),
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_audit_user (user_id),
  INDEX idx_audit_action (action),
  INDEX idx_audit_created (created_at)
) ENGINE=InnoDB;

-- ============================================================
-- 2. ACADEMIC STRUCTURE
-- ============================================================

CREATE TABLE sessions (
  id          INT PRIMARY KEY AUTO_INCREMENT,
  name        VARCHAR(50) NOT NULL UNIQUE,
  start_date  DATE NOT NULL,
  end_date    DATE NOT NULL,
  is_current  BOOLEAN DEFAULT FALSE,
  status      ENUM('upcoming','active','completed') DEFAULT 'upcoming',
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE semesters (
  id          INT PRIMARY KEY AUTO_INCREMENT,
  session_id  INT NOT NULL,
  name        VARCHAR(50) NOT NULL,
  start_date  DATE NOT NULL,
  end_date    DATE NOT NULL,
  is_current  BOOLEAN DEFAULT FALSE,
  status      ENUM('upcoming','active','completed') DEFAULT 'upcoming',
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE,
  UNIQUE KEY uk_session_semester (session_id, name)
) ENGINE=InnoDB;

CREATE TABLE departments (
  id          INT PRIMARY KEY AUTO_INCREMENT,
  code        VARCHAR(20) NOT NULL UNIQUE,
  name        VARCHAR(150) NOT NULL,
  description TEXT,
  is_active   BOOLEAN DEFAULT TRUE,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE programmes (
  id            INT PRIMARY KEY AUTO_INCREMENT,
  department_id INT NOT NULL,
  code          VARCHAR(20) NOT NULL UNIQUE,
  name          VARCHAR(200) NOT NULL,
  duration_years INT NOT NULL DEFAULT 4,
  description   TEXT,
  is_active     BOOLEAN DEFAULT TRUE,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE levels (
  id    INT PRIMARY KEY AUTO_INCREMENT,
  name  VARCHAR(50) NOT NULL UNIQUE,
  sort  INT NOT NULL DEFAULT 0
) ENGINE=InnoDB;

INSERT INTO levels (name, sort) VALUES
  ('100 Level', 100),
  ('200 Level', 200),
  ('300 Level', 300),
  ('400 Level', 400),
  ('500 Level', 500),
  ('600 Level', 600),
  ('700 Level', 700);

-- ============================================================
-- 3. USERS & AUTHENTICATION
-- ============================================================

CREATE TABLE roles (
  id          INT PRIMARY KEY AUTO_INCREMENT,
  name        VARCHAR(50) NOT NULL UNIQUE,
  description VARCHAR(255),
  is_system   BOOLEAN DEFAULT FALSE,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

INSERT INTO roles (name, description, is_system) VALUES
  ('super_admin', 'Full system access', TRUE),
  ('admin', 'Administrative access', TRUE),
  ('lecturer', 'Faculty/Lecturer access', TRUE),
  ('student', 'Student access', TRUE),
  ('parent', 'Parent/Guardian access', TRUE);

CREATE TABLE permissions (
  id          INT PRIMARY KEY AUTO_INCREMENT,
  name        VARCHAR(100) NOT NULL UNIQUE,
  module      VARCHAR(50) NOT NULL,
  description VARCHAR(255)
) ENGINE=InnoDB;

CREATE TABLE role_permissions (
  role_id       INT NOT NULL,
  permission_id INT NOT NULL,
  PRIMARY KEY (role_id, permission_id),
  FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
  FOREIGN KEY (permission_id) REFERENCES permissions(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE users (
  id                INT PRIMARY KEY AUTO_INCREMENT,
  role_id           INT NOT NULL,
  email             VARCHAR(150) NOT NULL UNIQUE,
  password_hash     VARCHAR(255) NOT NULL,
  first_name        VARCHAR(100) NOT NULL,
  last_name         VARCHAR(100) NOT NULL,
  other_names       VARCHAR(100),
  phone             VARCHAR(20),
  gender            ENUM('male','female','other'),
  date_of_birth     DATE,
  address           TEXT,
  avatar_url        VARCHAR(500),
  is_verified       BOOLEAN DEFAULT FALSE,
  is_active         BOOLEAN DEFAULT TRUE,
  last_login_at     TIMESTAMP NULL,
  password_changed_at TIMESTAMP NULL,
  created_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at        TIMESTAMP NULL,
  FOREIGN KEY (role_id) REFERENCES roles(id),
  INDEX idx_users_email (email),
  INDEX idx_users_role (role_id),
  INDEX idx_users_active (is_active)
) ENGINE=InnoDB;

CREATE TABLE refresh_tokens (
  id          INT PRIMARY KEY AUTO_INCREMENT,
  user_id     INT NOT NULL,
  token       VARCHAR(500) NOT NULL,
  expires_at  TIMESTAMP NOT NULL,
  revoked     BOOLEAN DEFAULT FALSE,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_refresh_token (token(255)),
  INDEX idx_refresh_user (user_id)
) ENGINE=InnoDB;

CREATE TABLE email_verifications (
  id          INT PRIMARY KEY AUTO_INCREMENT,
  user_id     INT NOT NULL,
  token       VARCHAR(255) NOT NULL UNIQUE,
  type        ENUM('verify_email','reset_password') NOT NULL,
  expires_at  TIMESTAMP NOT NULL,
  used_at     TIMESTAMP NULL,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_email_token (token)
) ENGINE=InnoDB;

-- ============================================================
-- 4. STUDENT SPECIFIC
-- ============================================================

CREATE TABLE students (
  id              INT PRIMARY KEY AUTO_INCREMENT,
  user_id         INT NOT NULL UNIQUE,
  matric_no       VARCHAR(20) NOT NULL UNIQUE,
  programme_id    INT NULL,
  current_level_id INT NULL,
  session_of_entry INT,
  status          ENUM('active','suspended','expelled','graduated','withdrawn') DEFAULT 'active',
  qr_code         TEXT,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_student_matric (matric_no),
  INDEX idx_student_status (status)
) ENGINE=InnoDB;

CREATE TABLE student_guardians (
  id              INT PRIMARY KEY AUTO_INCREMENT,
  student_id      INT NOT NULL,
  user_id         INT NOT NULL,
  relationship    VARCHAR(50) NOT NULL,
  is_emergency    BOOLEAN DEFAULT FALSE,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY uk_student_guardian (student_id, user_id)
) ENGINE=InnoDB;

-- ============================================================
-- 5. COURSES & ENROLLMENT
-- ============================================================

CREATE TABLE courses (
  id              INT PRIMARY KEY AUTO_INCREMENT,
  code            VARCHAR(20) NOT NULL UNIQUE,
  title           VARCHAR(200) NOT NULL,
  description     TEXT,
  credit_units    INT NOT NULL DEFAULT 3,
  level_id        INT NOT NULL,
  programme_id    INT NOT NULL,
  semester_id     INT,
  is_elective     BOOLEAN DEFAULT FALSE,
  is_active       BOOLEAN DEFAULT TRUE,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (level_id) REFERENCES levels(id),
  FOREIGN KEY (programme_id) REFERENCES programmes(id),
  FOREIGN KEY (semester_id) REFERENCES semesters(id) ON DELETE SET NULL,
  INDEX idx_course_code (code),
  INDEX idx_course_level (level_id)
) ENGINE=InnoDB;

CREATE TABLE course_prerequisites (
  course_id           INT NOT NULL,
  prerequisite_id     INT NOT NULL,
  PRIMARY KEY (course_id, prerequisite_id),
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  FOREIGN KEY (prerequisite_id) REFERENCES courses(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE course_lecturers (
  id          INT PRIMARY KEY AUTO_INCREMENT,
  course_id   INT NOT NULL,
  user_id     INT NOT NULL,
  session_id  INT NOT NULL,
  semester_id INT NOT NULL,
  is_coordinator BOOLEAN DEFAULT FALSE,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE,
  FOREIGN KEY (semester_id) REFERENCES semesters(id) ON DELETE CASCADE,
  UNIQUE KEY uk_course_lecturer_session (course_id, user_id, session_id, semester_id)
) ENGINE=InnoDB;

CREATE TABLE enrollments (
  id              INT PRIMARY KEY AUTO_INCREMENT,
  student_id      INT NOT NULL,
  course_id       INT NOT NULL,
  session_id      INT NOT NULL,
  semester_id     INT NOT NULL,
  status          ENUM('registered','approved','dropped','completed') DEFAULT 'registered',
  registered_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  approved_at     TIMESTAMP NULL,
  dropped_at      TIMESTAMP NULL,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE,
  FOREIGN KEY (semester_id) REFERENCES semesters(id) ON DELETE CASCADE,
  UNIQUE KEY uk_student_course_session (student_id, course_id, session_id, semester_id),
  INDEX idx_enrollment_status (status)
) ENGINE=InnoDB;

-- ============================================================
-- 6. ATTENDANCE
-- ============================================================

CREATE TABLE attendance (
  id              BIGINT PRIMARY KEY AUTO_INCREMENT,
  enrollment_id   INT NOT NULL,
  session_id      INT NOT NULL,
  semester_id     INT NOT NULL,
  date            DATE NOT NULL,
  status          ENUM('present','absent','late','excused') NOT NULL,
  marked_by       INT NOT NULL,
  remarks         TEXT,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE CASCADE,
  FOREIGN KEY (session_id) REFERENCES sessions(id),
  FOREIGN KEY (semester_id) REFERENCES semesters(id),
  FOREIGN KEY (marked_by) REFERENCES users(id),
  UNIQUE KEY uk_attendance (enrollment_id, date),
  INDEX idx_attendance_date (date)
) ENGINE=InnoDB;

-- ============================================================
-- 7. GRADES & RESULTS
-- ============================================================

CREATE TABLE grade_definitions (
  id          INT PRIMARY KEY AUTO_INCREMENT,
  grade       VARCHAR(2) NOT NULL UNIQUE,
  min_score   DECIMAL(5,2) NOT NULL,
  max_score   DECIMAL(5,2) NOT NULL,
  grade_point DECIMAL(3,2) NOT NULL,
  remark      VARCHAR(50)
) ENGINE=InnoDB;

INSERT INTO grade_definitions (grade, min_score, max_score, grade_point, remark) VALUES
  ('A', 70.00, 100.00, 5.00, 'Excellent'),
  ('B', 60.00, 69.99, 4.00, 'Very Good'),
  ('C', 50.00, 59.99, 3.00, 'Good'),
  ('D', 45.00, 49.99, 2.00, 'Fair'),
  ('E', 40.00, 44.99, 1.00, 'Pass'),
  ('F', 0.00, 39.99, 0.00, 'Fail');

CREATE TABLE assessments (
  id              INT PRIMARY KEY AUTO_INCREMENT,
  course_id       INT NOT NULL,
  semester_id     INT NOT NULL,
  title           VARCHAR(200) NOT NULL,
  type            ENUM('ca1','ca2','ca3','exam','other') NOT NULL,
  max_score       DECIMAL(5,2) NOT NULL,
  weight_percent  DECIMAL(5,2) NOT NULL,
  scheduled_date  DATE,
  created_by      INT NOT NULL,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  FOREIGN KEY (semester_id) REFERENCES semesters(id),
  FOREIGN KEY (created_by) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE scores (
  id              BIGINT PRIMARY KEY AUTO_INCREMENT,
  assessment_id   INT NOT NULL,
  enrollment_id   INT NOT NULL,
  score           DECIMAL(5,2) NOT NULL,
  graded_by       INT NOT NULL,
  graded_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  last_modified   TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (assessment_id) REFERENCES assessments(id) ON DELETE CASCADE,
  FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE CASCADE,
  FOREIGN KEY (graded_by) REFERENCES users(id),
  UNIQUE KEY uk_assessment_enrollment (assessment_id, enrollment_id)
) ENGINE=InnoDB;

CREATE TABLE results (
  id              INT PRIMARY KEY AUTO_INCREMENT,
  enrollment_id   INT NOT NULL UNIQUE,
  total_ca        DECIMAL(5,2) DEFAULT 0,
  exam_score      DECIMAL(5,2) DEFAULT 0,
  total_score     DECIMAL(5,2) DEFAULT 0,
  grade           VARCHAR(2),
  grade_point     DECIMAL(3,2) DEFAULT 0,
  credit_units    INT DEFAULT 0,
  gpq             DECIMAL(5,2) DEFAULT 0,
  status          ENUM('draft','submitted','approved','rejected') DEFAULT 'draft',
  submitted_by    INT,
  approved_by     INT,
  submitted_at    TIMESTAMP NULL,
  approved_at     TIMESTAMP NULL,
  remarks         TEXT,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE CASCADE,
  FOREIGN KEY (submitted_by) REFERENCES users(id),
  FOREIGN KEY (approved_by) REFERENCES users(id),
  INDEX idx_result_status (status)
) ENGINE=InnoDB;

CREATE TABLE result_approval_workflow (
  id              INT PRIMARY KEY AUTO_INCREMENT,
  result_id       INT NOT NULL,
  reviewer_id     INT NOT NULL,
  action          ENUM('submitted','approved','rejected','returned') NOT NULL,
  comments        TEXT,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (result_id) REFERENCES results(id) ON DELETE CASCADE,
  FOREIGN KEY (reviewer_id) REFERENCES users(id)
) ENGINE=InnoDB;

-- ============================================================
-- 8. PAYMENTS & FEES
-- ============================================================

CREATE TABLE fee_types (
  id              INT PRIMARY KEY AUTO_INCREMENT,
  name            VARCHAR(200) NOT NULL,
  description     TEXT,
  amount          DECIMAL(10,2) NOT NULL,
  is_annual       BOOLEAN DEFAULT FALSE,
  is_mandatory    BOOLEAN DEFAULT TRUE,
  programme_id    INT,
  level_id        INT,
  is_active       BOOLEAN DEFAULT TRUE,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (programme_id) REFERENCES programmes(id) ON DELETE SET NULL,
  FOREIGN KEY (level_id) REFERENCES levels(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE fee_invoices (
  id              INT PRIMARY KEY AUTO_INCREMENT,
  student_id      INT NOT NULL,
  session_id      INT NOT NULL,
  semester_id     INT NOT NULL,
  invoice_no      VARCHAR(30) NOT NULL UNIQUE,
  total_amount    DECIMAL(10,2) NOT NULL,
  paid_amount     DECIMAL(10,2) DEFAULT 0,
  balance         DECIMAL(10,2) DEFAULT 0,
  due_date        DATE,
  status          ENUM('pending','partial','paid','overdue','cancelled') DEFAULT 'pending',
  issued_by       INT,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  FOREIGN KEY (session_id) REFERENCES sessions(id),
  FOREIGN KEY (semester_id) REFERENCES semesters(id),
  FOREIGN KEY (issued_by) REFERENCES users(id),
  INDEX idx_invoice_student (student_id),
  INDEX idx_invoice_status (status)
) ENGINE=InnoDB;

CREATE TABLE invoice_items (
  id              INT PRIMARY KEY AUTO_INCREMENT,
  invoice_id      INT NOT NULL,
  fee_type_id     INT NOT NULL,
  amount          DECIMAL(10,2) NOT NULL,
  FOREIGN KEY (invoice_id) REFERENCES fee_invoices(id) ON DELETE CASCADE,
  FOREIGN KEY (fee_type_id) REFERENCES fee_types(id)
) ENGINE=InnoDB;

CREATE TABLE payments (
  id              INT PRIMARY KEY AUTO_INCREMENT,
  invoice_id      INT NOT NULL,
  student_id      INT NOT NULL,
  amount          DECIMAL(10,2) NOT NULL,
  payment_method  ENUM('cash','bank_transfer','card','pos','online') NOT NULL,
  reference_no    VARCHAR(100) NOT NULL UNIQUE,
  receipt_no      VARCHAR(30) NOT NULL UNIQUE,
  payment_date    DATE NOT NULL,
  verified_by     INT,
  verified_at     TIMESTAMP NULL,
  status          ENUM('pending','verified','failed','refunded') DEFAULT 'pending',
  notes           TEXT,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (invoice_id) REFERENCES fee_invoices(id) ON DELETE CASCADE,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  FOREIGN KEY (verified_by) REFERENCES users(id),
  INDEX idx_payment_receipt (receipt_no),
  INDEX idx_payment_status (status)
) ENGINE=InnoDB;

-- ============================================================
-- 9. TIMETABLE
-- ============================================================

CREATE TABLE venues (
  id          INT PRIMARY KEY AUTO_INCREMENT,
  name        VARCHAR(100) NOT NULL,
  capacity    INT,
  building    VARCHAR(100),
  is_active   BOOLEAN DEFAULT TRUE
) ENGINE=InnoDB;

CREATE TABLE timetable_entries (
  id              INT PRIMARY KEY AUTO_INCREMENT,
  course_id       INT NOT NULL,
  lecturer_id     INT NOT NULL,
  venue_id        INT NOT NULL,
  session_id      INT NOT NULL,
  semester_id     INT NOT NULL,
  day_of_week     ENUM('monday','tuesday','wednesday','thursday','friday','saturday') NOT NULL,
  start_time      TIME NOT NULL,
  end_time        TIME NOT NULL,
  group_name      VARCHAR(50),
  is_active       BOOLEAN DEFAULT TRUE,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  FOREIGN KEY (lecturer_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (venue_id) REFERENCES venues(id) ON DELETE CASCADE,
  FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE,
  FOREIGN KEY (semester_id) REFERENCES semesters(id) ON DELETE CASCADE,
  INDEX idx_timetable_day (day_of_week)
) ENGINE=InnoDB;

-- ============================================================
-- 10. COMMUNICATION
-- ============================================================

CREATE TABLE announcements (
  id              INT PRIMARY KEY AUTO_INCREMENT,
  title           VARCHAR(200) NOT NULL,
  content         TEXT NOT NULL,
  audience        ENUM('all','students','lecturers','admins','specific') DEFAULT 'all',
  programme_id    INT,
  level_id        INT,
  created_by      INT NOT NULL,
  is_pinned       BOOLEAN DEFAULT FALSE,
  is_active       BOOLEAN DEFAULT TRUE,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES users(id),
  FOREIGN KEY (programme_id) REFERENCES programmes(id) ON DELETE SET NULL,
  FOREIGN KEY (level_id) REFERENCES levels(id) ON DELETE SET NULL,
  INDEX idx_announcement_audience (audience)
) ENGINE=InnoDB;

CREATE TABLE notifications (
  id              BIGINT PRIMARY KEY AUTO_INCREMENT,
  user_id         INT NOT NULL,
  title           VARCHAR(200) NOT NULL,
  message         TEXT NOT NULL,
  type            ENUM('info','warning','success','error') DEFAULT 'info',
  reference_type  VARCHAR(50),
  reference_id    INT,
  is_read         BOOLEAN DEFAULT FALSE,
  read_at         TIMESTAMP NULL,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_notification_user (user_id),
  INDEX idx_notification_read (is_read)
) ENGINE=InnoDB;

-- ============================================================
-- 11. COURSE MATERIALS
-- ============================================================

CREATE TABLE course_materials (
  id              INT PRIMARY KEY AUTO_INCREMENT,
  course_id       INT NOT NULL,
  title           VARCHAR(200) NOT NULL,
  description     TEXT,
  file_url        VARCHAR(500) NOT NULL,
  file_type       VARCHAR(50),
  file_size       INT,
  uploaded_by     INT NOT NULL,
  is_active       BOOLEAN DEFAULT TRUE,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  FOREIGN KEY (uploaded_by) REFERENCES users(id)
) ENGINE=InnoDB;

-- ============================================================
-- 12. ASSIGNMENTS
-- ============================================================

CREATE TABLE assignments (
  id              INT PRIMARY KEY AUTO_INCREMENT,
  course_id       INT NOT NULL,
  title           VARCHAR(200) NOT NULL,
  description     TEXT,
  total_marks     DECIMAL(5,2) NOT NULL,
  due_date        DATETIME NOT NULL,
  file_url        VARCHAR(500),
  created_by      INT NOT NULL,
  is_active       BOOLEAN DEFAULT TRUE,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE submissions (
  id              INT PRIMARY KEY AUTO_INCREMENT,
  assignment_id   INT NOT NULL,
  student_id      INT NOT NULL,
  file_url        VARCHAR(500) NOT NULL,
  content         TEXT,
  score           DECIMAL(5,2),
  feedback        TEXT,
  graded_by       INT,
  graded_at       TIMESTAMP NULL,
  submitted_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  is_late         BOOLEAN DEFAULT FALSE,
  FOREIGN KEY (assignment_id) REFERENCES assignments(id) ON DELETE CASCADE,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  FOREIGN KEY (graded_by) REFERENCES users(id),
  UNIQUE KEY uk_assignment_student (assignment_id, student_id)
) ENGINE=InnoDB;

-- ============================================================
-- 13. LIBRARY
-- ============================================================

CREATE TABLE library_items (
  id              INT PRIMARY KEY AUTO_INCREMENT,
  title           VARCHAR(300) NOT NULL,
  author          VARCHAR(200),
  isbn            VARCHAR(20) UNIQUE,
  publisher       VARCHAR(200),
  category        VARCHAR(100),
  item_type       ENUM('book','journal','thesis','past_question','other') DEFAULT 'book',
  file_url        VARCHAR(500),
  is_physical     BOOLEAN DEFAULT FALSE,
  quantity        INT DEFAULT 1,
  available       INT DEFAULT 1,
  is_active       BOOLEAN DEFAULT TRUE,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ============================================================
-- 14. INDEXES & FULLTEXT SEARCH
-- ============================================================

ALTER TABLE users ADD FULLTEXT INDEX ft_users_names (first_name, last_name, other_names);
ALTER TABLE courses ADD FULLTEXT INDEX ft_courses (code, title);
ALTER TABLE departments ADD FULLTEXT INDEX ft_departments (name);
ALTER TABLE programmes ADD FULLTEXT INDEX ft_programmes (name);

-- ============================================================
-- 15. MIGRATIONS (for existing databases)
-- ============================================================

-- Migration 1: Make programme_id and current_level_id nullable with no FK constraints
-- Run these if you already have an existing database (fresh installs use the CREATE TABLE above)
--
-- ALTER TABLE students DROP FOREIGN KEY IF EXISTS students_ibfk_2;
-- ALTER TABLE students DROP FOREIGN KEY IF EXISTS students_ibfk_3;
-- ALTER TABLE students MODIFY programme_id INT NULL;
-- ALTER TABLE students MODIFY current_level_id INT NULL;
