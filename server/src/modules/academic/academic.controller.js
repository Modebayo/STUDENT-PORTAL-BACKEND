import * as academicService from './academic.service.js';
import { toCamelCase } from '../../utils/helpers.js';

export async function listSessions(req, res, next) {
  try {
    const result = await academicService.listSessions(req.pagination);
    res.json({ status: 'success', ...result });
  } catch (error) { next(error); }
}

export async function getSessionById(req, res, next) {
  try {
    const session = await academicService.getSessionById(req.params.id);
    res.json({ status: 'success', data: session });
  } catch (error) { next(error); }
}

export async function createSession(req, res, next) {
  try {
    const session = await academicService.createSession(req.body);
    res.status(201).json({ status: 'success', data: session });
  } catch (error) { next(error); }
}

export async function updateSession(req, res, next) {
  try {
    const session = await academicService.updateSession(req.params.id, req.body);
    res.json({ status: 'success', data: session });
  } catch (error) { next(error); }
}

export async function deleteSession(req, res, next) {
  try {
    await academicService.deleteSession(req.params.id);
    res.json({ status: 'success', message: 'Session deleted successfully' });
  } catch (error) { next(error); }
}

export async function setCurrentSession(req, res, next) {
  try {
    const session = await academicService.setCurrentSession(req.params.id);
    res.json({ status: 'success', data: session });
  } catch (error) { next(error); }
}

export async function listSemesters(req, res, next) {
  try {
    const result = await academicService.listSemesters(req.pagination, {
      sessionId: req.query.sessionId,
      isCurrent: req.query.isCurrent,
    });
    result.data = toCamelCase(result.data);
    res.json({ status: 'success', ...result });
  } catch (error) { next(error); }
}

export async function getSemesterById(req, res, next) {
  try {
    const semester = await academicService.getSemesterById(req.params.id);
    res.json({ status: 'success', data: semester });
  } catch (error) { next(error); }
}

export async function createSemester(req, res, next) {
  try {
    const semester = await academicService.createSemester(req.body);
    res.status(201).json({ status: 'success', data: semester });
  } catch (error) { next(error); }
}

export async function updateSemester(req, res, next) {
  try {
    const semester = await academicService.updateSemester(req.params.id, req.body);
    res.json({ status: 'success', data: semester });
  } catch (error) { next(error); }
}

export async function deleteSemester(req, res, next) {
  try {
    await academicService.deleteSemester(req.params.id);
    res.json({ status: 'success', message: 'Semester deleted successfully' });
  } catch (error) { next(error); }
}

export async function setCurrentSemester(req, res, next) {
  try {
    const semester = await academicService.setCurrentSemester(req.params.id);
    res.json({ status: 'success', data: semester });
  } catch (error) { next(error); }
}

export async function listDepartments(req, res, next) {
  try {
    const result = await academicService.listDepartments(req.pagination, req.query.search);
    res.json({ status: 'success', ...result });
  } catch (error) { next(error); }
}

export async function getDepartmentById(req, res, next) {
  try {
    const department = await academicService.getDepartmentById(req.params.id);
    res.json({ status: 'success', data: department });
  } catch (error) { next(error); }
}

export async function createDepartment(req, res, next) {
  try {
    const department = await academicService.createDepartment(req.body);
    res.status(201).json({ status: 'success', data: department });
  } catch (error) { next(error); }
}

export async function updateDepartment(req, res, next) {
  try {
    const department = await academicService.updateDepartment(req.params.id, req.body);
    res.json({ status: 'success', data: department });
  } catch (error) { next(error); }
}

export async function deleteDepartment(req, res, next) {
  try {
    await academicService.deleteDepartment(req.params.id);
    res.json({ status: 'success', message: 'Department deleted successfully' });
  } catch (error) { next(error); }
}

export async function listProgrammes(req, res, next) {
  try {
    const result = await academicService.listProgrammes(req.pagination, req.query.departmentId);
    res.json({ status: 'success', ...result });
  } catch (error) { next(error); }
}

export async function getProgrammeById(req, res, next) {
  try {
    const programme = await academicService.getProgrammeById(req.params.id);
    res.json({ status: 'success', data: programme });
  } catch (error) { next(error); }
}

export async function createProgramme(req, res, next) {
  try {
    const programme = await academicService.createProgramme(req.body);
    res.status(201).json({ status: 'success', data: programme });
  } catch (error) { next(error); }
}

export async function updateProgramme(req, res, next) {
  try {
    const programme = await academicService.updateProgramme(req.params.id, req.body);
    res.json({ status: 'success', data: programme });
  } catch (error) { next(error); }
}

export async function deleteProgramme(req, res, next) {
  try {
    await academicService.deleteProgramme(req.params.id);
    res.json({ status: 'success', message: 'Programme deleted successfully' });
  } catch (error) { next(error); }
}

export async function listCourses(req, res, next) {
  try {
    const result = await academicService.listCourses(req.pagination, {
      programmeId: req.query.programmeId,
      levelId: req.query.levelId,
      semesterId: req.query.semesterId,
      search: req.query.search,
      lecturerId: req.query.lecturerId,
    });
    result.data = toCamelCase(result.data);
    res.json({ status: 'success', ...result });
  } catch (error) { next(error); }
}

export async function getCourseById(req, res, next) {
  try {
    const course = await academicService.getCourseById(req.params.id);
    res.json({ status: 'success', data: course });
  } catch (error) { next(error); }
}

export async function createCourse(req, res, next) {
  try {
    const course = await academicService.createCourse(req.body);
    res.status(201).json({ status: 'success', data: course });
  } catch (error) { next(error); }
}

export async function updateCourse(req, res, next) {
  try {
    const course = await academicService.updateCourse(req.params.id, req.body);
    res.json({ status: 'success', data: course });
  } catch (error) { next(error); }
}

export async function deleteCourse(req, res, next) {
  try {
    await academicService.deleteCourse(req.params.id);
    res.json({ status: 'success', message: 'Course deleted successfully' });
  } catch (error) { next(error); }
}

export async function listVenues(req, res, next) {
  try {
    const result = await academicService.listVenues(req.pagination);
    res.json({ status: 'success', ...result });
  } catch (error) { next(error); }
}

export async function createVenue(req, res, next) {
  try {
    const venue = await academicService.createVenue(req.body);
    res.status(201).json({ status: 'success', data: venue });
  } catch (error) { next(error); }
}

export async function updateVenue(req, res, next) {
  try {
    const venue = await academicService.updateVenue(req.params.id, req.body);
    res.json({ status: 'success', data: venue });
  } catch (error) { next(error); }
}

export async function deleteVenue(req, res, next) {
  try {
    await academicService.deleteVenue(req.params.id);
    res.json({ status: 'success', message: 'Venue deleted successfully' });
  } catch (error) { next(error); }
}

export async function listTimetableEntries(req, res, next) {
  try {
    const entries = await academicService.listTimetableEntries(req.query.semesterId);
    res.json({ status: 'success', data: entries });
  } catch (error) { next(error); }
}

export async function createTimetableEntry(req, res, next) {
  try {
    const entry = await academicService.createTimetableEntry(req.body);
    res.status(201).json({ status: 'success', data: entry });
  } catch (error) { next(error); }
}

export async function updateTimetableEntry(req, res, next) {
  try {
    const entry = await academicService.updateTimetableEntry(req.params.id, req.body);
    res.json({ status: 'success', data: entry });
  } catch (error) { next(error); }
}

export async function deleteTimetableEntry(req, res, next) {
  try {
    await academicService.deleteTimetableEntry(req.params.id);
    res.json({ status: 'success', message: 'Timetable entry deleted successfully' });
  } catch (error) { next(error); }
}

export async function listEnrollments(req, res, next) {
  try {
    const result = await academicService.listEnrollments(req.pagination, {
      courseId: req.query.courseId,
      studentId: req.query.studentId,
      sessionId: req.query.sessionId,
      semesterId: req.query.semesterId,
      status: req.query.status,
    });
    result.data = toCamelCase(result.data);
    res.json({ status: 'success', ...result });
  } catch (error) { next(error); }
}

export async function createEnrollment(req, res, next) {
  try {
    const enrollment = await academicService.createEnrollment(req.body);
    res.status(201).json({ status: 'success', data: enrollment });
  } catch (error) { next(error); }
}

export async function approveEnrollment(req, res, next) {
  try {
    const enrollment = await academicService.approveEnrollment(req.params.id);
    res.json({ status: 'success', data: enrollment });
  } catch (error) { next(error); }
}

export async function dropEnrollment(req, res, next) {
  try {
    await academicService.dropEnrollment(req.params.id);
    res.json({ status: 'success', message: 'Enrollment dropped' });
  } catch (error) { next(error); }
}

export async function listCourseMaterials(req, res, next) {
  try {
    const materials = await academicService.listCourseMaterials(req.params.courseId);
    res.json({ status: 'success', data: toCamelCase(materials) });
  } catch (error) { next(error); }
}

export async function createCourseMaterial(req, res, next) {
  try {
    const data = {
      courseId: req.params.courseId,
      title: req.body.title,
      description: req.body.description,
      fileUrl: req.file ? `/uploads/${req.file.filename}` : req.body.fileUrl,
      fileType: req.file ? req.file.mimetype : req.body.fileType,
      fileSize: req.file ? req.file.size : req.body.fileSize,
      uploadedBy: req.user.id,
    };
    const material = await academicService.createCourseMaterial(data);
    res.status(201).json({ status: 'success', data: material });
  } catch (error) { next(error); }
}

export async function deleteCourseMaterial(req, res, next) {
  try {
    await academicService.deleteCourseMaterial(req.params.id);
    res.json({ status: 'success', message: 'Course material deleted' });
  } catch (error) { next(error); }
}

export async function listLevels(req, res, next) {
  try {
    const levels = await academicService.listLevels();
    res.json({ status: 'success', data: levels });
  } catch (error) { next(error); }
}