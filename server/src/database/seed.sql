-- ============================================================
-- SEED DATA FOR SCHOOL PORTAL
-- ============================================================

USE school_portal;

-- Departments
INSERT INTO departments (code, name) VALUES
('CSC', 'Computer Science'),
('MTH', 'Mathematics'),
('PHY', 'Physics'),
('CHM', 'Chemistry'),
('BIO', 'Biology'),
('ENG', 'English Language & Literature'),
('ECO', 'Economics'),
('ACC', 'Accounting'),
('BUS', 'Business Administration'),
('LAW', 'Law');

-- Programmes
INSERT INTO programmes (department_id, code, name, duration_years) VALUES
(1, 'BSC-CSC', 'B.Sc. Computer Science', 4),
(1, 'BSC-CIS', 'B.Sc. Computer Information Systems', 4),
(1, 'BSC-SWE', 'B.Sc. Software Engineering', 5),
(2, 'BSC-MTH', 'B.Sc. Mathematics', 4),
(2, 'BSC-STA', 'B.Sc. Statistics', 4),
(3, 'BSC-PHY', 'B.Sc. Physics', 4),
(4, 'BSC-CHM', 'B.Sc. Chemistry', 4),
(5, 'BSC-BIO', 'B.Sc. Biology', 4),
(6, 'BA-ENG', 'B.A. English', 4),
(7, 'BSC-ECO', 'B.Sc. Economics', 4),
(8, 'BSC-ACC', 'B.Sc. Accounting', 4),
(9, 'BSC-BUS', 'B.Sc. Business Administration', 4),
(10, 'LLB', 'LL.B. Law', 5);

-- Sessions (Academic Years)
INSERT INTO sessions (name, start_date, end_date, is_current, status) VALUES
('2023/2024', '2023-09-01', '2024-08-31', FALSE, 'completed'),
('2024/2025', '2024-09-01', '2025-08-31', TRUE, 'active'),
('2025/2026', '2025-09-01', '2026-08-31', FALSE, 'upcoming');

-- Semesters
INSERT INTO semesters (session_id, name, start_date, end_date, is_current, status) VALUES
(1, 'First Semester', '2023-09-01', '2024-01-15', FALSE, 'completed'),
(1, 'Second Semester', '2024-01-16', '2024-08-31', FALSE, 'completed'),
(2, 'First Semester', '2024-09-01', '2025-01-15', TRUE, 'active'),
(2, 'Second Semester', '2025-01-16', '2025-08-31', FALSE, 'upcoming'),
(3, 'First Semester', '2025-09-01', '2026-01-15', FALSE, 'upcoming'),
(3, 'Second Semester', '2026-01-16', '2026-08-31', FALSE, 'upcoming');

-- Courses (Computer Science - 100 Level First Semester)
INSERT INTO courses (code, title, description, credit_units, level_id, programme_id, semester_id, is_elective)
VALUES
('CSC101', 'Introduction to Computer Science', 'Fundamentals of computing', 3, 1, 1, 1, FALSE),
('CSC103', 'Programming Fundamentals', 'Introduction to programming using Python', 3, 1, 1, 1, FALSE),
('CSC105', 'Introduction to Information Technology', 'Basic IT concepts and applications', 2, 1, 1, 1, FALSE),
('MTH101', 'General Mathematics I', 'Algebra and trigonometry', 3, 1, 1, 1, FALSE),
('MTH103', 'Vectors and Geometry', 'Vector algebra and coordinate geometry', 2, 1, 1, 1, FALSE),
('PHY101', 'General Physics I', 'Mechanics and properties of matter', 3, 1, 1, 1, FALSE),
('PHY103', 'General Physics Laboratory I', 'Experimental physics', 1, 1, 1, 1, FALSE),
('CHM101', 'General Chemistry I', 'Inorganic and physical chemistry', 3, 1, 1, 1, FALSE),
('ENG101', 'English Language I', 'Use of English and communication skills', 2, 1, 1, 1, FALSE),
('GST101', 'Nigeria Peoples and Culture', 'Nigerian heritage and culture', 2, 1, 1, 1, FALSE);

-- 100 Level Second Semester
INSERT INTO courses (code, title, description, credit_units, level_id, programme_id, semester_id, is_elective)
VALUES
('CSC102', 'Computer Literacy', 'Practical computer skills', 2, 1, 1, 2, FALSE),
('CSC104', 'Object-Oriented Programming', 'OOP concepts using Java', 3, 1, 1, 2, FALSE),
('MTH102', 'General Mathematics II', 'Calculus and differential equations', 3, 1, 1, 2, FALSE),
('MTH104', 'Linear Algebra', 'Matrix theory and linear transformations', 2, 1, 1, 2, FALSE),
('PHY102', 'General Physics II', 'Electricity, magnetism and modern physics', 3, 1, 1, 2, FALSE),
('PHY104', 'General Physics Laboratory II', 'Advanced experimental physics', 1, 1, 1, 2, FALSE),
('CHM102', 'General Chemistry II', 'Organic chemistry', 3, 1, 1, 2, FALSE),
('ENG102', 'English Language II', 'Academic writing and research', 2, 1, 1, 2, FALSE),
('GST102', 'Introduction to Philosophy', 'Philosophical reasoning', 2, 1, 1, 2, FALSE),
('GST103', 'Introduction to Logic', 'Logical reasoning and critical thinking', 2, 1, 1, 1, FALSE);

-- 200 Level First Semester
INSERT INTO courses (code, title, description, credit_units, level_id, programme_id, semester_id, is_elective)
VALUES
('CSC201', 'Data Structures', 'Linear and non-linear data structures', 3, 2, 1, 1, FALSE),
('CSC203', 'Digital Logic Design', 'Boolean algebra and logic circuits', 3, 2, 1, 1, FALSE),
('CSC205', 'Computer Architecture', 'Computer organization and architecture', 3, 2, 1, 1, FALSE),
('CSC207', 'Web Design and Development', 'HTML, CSS, JavaScript fundamentals', 3, 2, 1, 1, FALSE),
('MTH201', 'Mathematical Methods', 'Mathematical methods for scientists', 3, 2, 1, 1, FALSE),
('STA201', 'Probability and Statistics I', 'Basic probability theory', 2, 2, 1, 1, FALSE),
('CSC299', 'Industrial Attachment I', 'Industrial work experience', 2, 2, 1, 2, FALSE);

-- Courses for 200L Second Semester
INSERT INTO courses (code, title, description, credit_units, level_id, programme_id, semester_id, is_elective)
VALUES
('CSC202', 'Discrete Mathematics', 'Set theory, graph theory, combinatorics', 3, 2, 1, 2, FALSE),
('CSC204', 'Operating Systems', 'OS concepts, processes, memory management', 3, 2, 1, 2, FALSE),
('CSC206', 'Introduction to DBMS', 'Database concepts, SQL, normalization', 3, 2, 1, 2, FALSE),
('CSC208', 'Object-Oriented Programming II', 'Advanced OOP with C++', 3, 2, 1, 2, FALSE),
('CSC210', 'Assembly Language Programming', 'Low-level programming', 2, 2, 1, 2, FALSE);

-- Venues
INSERT INTO venues (name, capacity, building) VALUES
('Lecture Hall A', 200, 'Main Building'),
('Lecture Hall B', 150, 'Science Complex'),
('Lecture Hall C', 100, 'Arts Building'),
('Lab 1', 60, 'Science Complex'),
('Lab 2', 40, 'Science Complex'),
('Lab 3', 30, 'Engineering Block'),
('Room 101', 50, 'Main Building'),
('Room 102', 40, 'Main Building'),
('Room 103', 30, 'Main Building'),
('Auditorium', 500, 'Student Centre');

-- Fee Types
INSERT INTO fee_types (name, description, amount, is_annual, is_mandatory, programme_id, level_id) VALUES
('Tuition Fee', 'Basic tuition fee per session', 150000.00, TRUE, TRUE, NULL, NULL),
('Acceptance Fee', 'One-time acceptance fee for new students', 25000.00, FALSE, TRUE, NULL, 1),
('Development Levy', 'Infrastructure development levy', 15000.00, TRUE, TRUE, NULL, NULL),
('ICT Fee', 'Information technology service fee', 10000.00, TRUE, TRUE, NULL, NULL),
('Library Fee', 'Library access and services', 8000.00, TRUE, TRUE, NULL, NULL),
('Sports Fee', 'Sports and recreation', 5000.00, TRUE, FALSE, NULL, NULL),
('Health Insurance', 'Student health insurance scheme', 7000.00, TRUE, TRUE, NULL, NULL),
('Accommodation', 'Hostel accommodation fee', 80000.00, TRUE, FALSE, NULL, NULL),
('Matriculation Fee', 'Matriculation ceremony fee', 5000.00, FALSE, TRUE, NULL, 1),
('ID Card', 'Student identity card', 2000.00, FALSE, TRUE, NULL, NULL),
('Result Verification', 'Transcript/result verification', 5000.00, FALSE, TRUE, NULL, NULL),
('Laboratory Fee', 'Science laboratory fee', 12000.00, TRUE, TRUE, 1, NULL),
('SIWES/Industrial Training', 'Student industrial work experience scheme', 10000.00, TRUE, TRUE, NULL, 2);

-- ============================================================
-- USERS (Password is hashed: "password123" for all)
-- ============================================================

INSERT INTO users (role_id, email, password_hash, first_name, last_name, phone, gender, is_verified, is_active)
VALUES
-- Super Admin
(1, 'admin@schoolportal.edu', '$2a$10$8K1D6jK8X5H5G5H5G5H5GO5H5G5H5G5H5G5H5G5H5G5H5G5H5G', 'Super', 'Admin', '08010000001', 'male', TRUE, TRUE),
-- Admin
(2, 'registrar@schoolportal.edu', '$2a$10$8K1D6jK8X5H5G5H5G5H5GO5H5G5H5G5H5G5H5G5H5G5H5G5H5G', 'John', 'Registrar', '08010000002', 'male', TRUE, TRUE),
(2, 'academics@schoolportal.edu', '$2a$10$8K1D6jK8X5H5G5H5G5H5GO5H5G5H5G5H5G5H5G5H5G5H5G5H5G', 'Jane', 'Dean', '08010000003', 'female', TRUE, TRUE),
-- Lecturers
(3, 'dr.oyeka@schoolportal.edu', '$2a$10$8K1D6jK8X5H5G5H5G5H5GO5H5G5H5G5H5G5H5G5H5G5H5G5H5G', 'Chukwudi', 'Oyeka', '08020000001', 'male', TRUE, TRUE),
(3, 'dr.okonkwo@schoolportal.edu', '$2a$10$8K1D6jK8X5H5G5H5G5H5GO5H5G5H5G5H5G5H5G5H5G5H5G5H5G', 'Ngozi', 'Okonkwo', '08020000002', 'female', TRUE, TRUE),
(3, 'prof.adeyemi@schoolportal.edu', '$2a$10$8K1D6jK8X5H5G5H5G5H5GO5H5G5H5G5H5G5H5G5H5G5H5G5H5G', 'Adebayo', 'Adeyemi', '08020000003', 'male', TRUE, TRUE),
(3, 'dr.obi@schoolportal.edu', '$2a$10$8K1D6jK8X5H5G5H5G5H5GO5H5G5H5G5H5G5H5G5H5G5H5G5H5G', 'Ifeanyi', 'Obi', '08020000004', 'male', TRUE, TRUE),
(3, 'ms.okeke@schoolportal.edu', '$2a$10$8K1D6jK8X5H5G5H5G5H5GO5H5G5H5G5H5G5H5G5H5G5H5G5H5G', 'Chioma', 'Okeke', '08020000005', 'female', TRUE, TRUE),
-- Students
(4, 'student.001@schoolportal.edu', '$2a$10$8K1D6jK8X5H5G5H5G5H5GO5H5G5H5G5H5G5H5G5H5G5H5G5H5G', 'Emeka', 'Okafor', '08030000001', 'male', TRUE, TRUE),
(4, 'student.002@schoolportal.edu', '$2a$10$8K1D6jK8X5H5G5H5G5H5GO5H5G5H5G5H5G5H5G5H5G5H5G5H5G', 'Aisha', 'Mohammed', '08030000002', 'female', TRUE, TRUE),
(4, 'student.003@schoolportal.edu', '$2a$10$8K1D6jK8X5H5G5H5G5H5GO5H5G5H5G5H5G5H5G5H5G5H5G5H5G', 'Oluwaseun', 'Adebayo', '08030000003', 'female', TRUE, TRUE),
(4, 'student.004@schoolportal.edu', '$2a$10$8K1D6jK8X5H5G5H5G5H5GO5H5G5H5G5H5G5H5G5H5G5H5G5H5G', 'Chinedu', 'Nwafor', '08030000004', 'male', TRUE, TRUE),
(4, 'student.005@schoolportal.edu', '$2a$10$8K1D6jK8X5H5G5H5G5H5GO5H5G5H5G5H5G5H5G5H5G5H5G5H5G', 'Blessing', 'Okon', '08030000005', 'female', TRUE, TRUE),
(4, 'student.006@schoolportal.edu', '$2a$10$8K1D6jK8X5H5G5H5G5H5GO5H5G5H5G5H5G5H5G5H5G5H5G5H5G', 'Ibrahim', 'Suleiman', '08030000006', 'male', TRUE, TRUE),
(4, 'student.007@schoolportal.edu', '$2a$10$8K1D6jK8X5H5G5H5G5H5GO5H5G5H5G5H5G5H5G5H5G5H5G5H5G', 'Nkechi', 'Ezeh', '08030000007', 'female', TRUE, TRUE),
(4, 'student.008@schoolportal.edu', '$2a$10$8K1D6jK8X5H5G5H5G5H5GO5H5G5H5G5H5G5H5G5H5G5H5G5H5G', 'David', 'Yakubu', '08030000008', 'male', TRUE, TRUE);

-- Students table
INSERT INTO students (user_id, matric_no, programme_id, current_level_id, session_of_entry, status)
VALUES
(9, 'CSC/2024/001', 1, 1, 2024, 'active'),
(10, 'CSC/2024/002', 1, 1, 2024, 'active'),
(11, 'CSC/2024/003', 1, 1, 2024, 'active'),
(12, 'CSC/2024/004', 3, 1, 2024, 'active'),
(13, 'CSC/2024/005', 1, 1, 2024, 'active'),
(14, 'CSC/2024/006', 1, 1, 2024, 'active'),
(15, 'CSC/2024/007', 1, 1, 2024, 'active'),
(16, 'CSC/2024/008', 3, 1, 2024, 'active');

-- Course Lecturers assignments
INSERT INTO course_lecturers (course_id, user_id, session_id, semester_id, is_coordinator)
SELECT c.id, 4, 2, 3, TRUE FROM courses c WHERE c.code = 'CSC101' UNION ALL
SELECT c.id, 4, 2, 3, FALSE FROM courses c WHERE c.code = 'CSC103' UNION ALL
SELECT c.id, 5, 2, 3, TRUE FROM courses c WHERE c.code = 'CSC105' UNION ALL
SELECT c.id, 6, 2, 3, TRUE FROM courses c WHERE c.code = 'MTH101' UNION ALL
SELECT c.id, 7, 2, 3, FALSE FROM courses c WHERE c.code = 'MTH103' UNION ALL
SELECT c.id, 8, 2, 3, TRUE FROM courses c WHERE c.code = 'PHY101';

-- Announcements
INSERT INTO announcements (title, content, audience, created_by) VALUES
('Welcome to the 2024/2025 Academic Session', 'Welcome all returning and new students to the 2024/2025 academic session. Classes begin on Monday, September 1st, 2024.', 'all', 1),
('Course Registration Deadline', 'Course registration for First Semester closes on September 30th, 2024. Late registration attracts a penalty fee.', 'students', 2),
('Faculty Meeting', 'All faculty members are requested to attend the departmental meeting on Friday, September 5th at 10:00 AM in the Conference Room.', 'lecturers', 3),
('Payment of School Fees', 'All students are advised to pay their school fees on or before the deadline to avoid disruption of academic activities.', 'students', 2),
('Library Opening Hours Extended', 'The university library will now open from 7:00 AM to 10:00 PM during the examination period.', 'students', 1);

-- System Settings
INSERT INTO system_settings (setting_key, setting_value, description) VALUES
('school_name', 'Excel Heights University', 'Full name of the institution'),
('school_short_name', 'EHU', 'Abbreviated name'),
('school_address', '123 University Road, Abuja, Nigeria', 'Physical address'),
('school_email', 'info@excelheights.edu', 'Primary contact email'),
('school_phone', '+234-800-000-0000', 'Primary contact phone'),
('current_session_id', '2', 'Currently active academic session'),
('current_semester_id', '3', 'Currently active semester'),
('accent_color', '#2563eb', 'System accent color'),
('logo_url', '/images/logo.png', 'School logo URL'),
('grading_system', '5.0', 'Maximum GPA scale'),
('pass_mark', '40', 'Minimum pass mark'),
('result_approval_required', 'true', 'Whether results need approval');
