import * as studentService from './student.service.js';

export async function list(req, res, next) {
  try {
    const result = await studentService.listStudents({ ...req.pagination, ...req.query });
    res.json({ status: 'success', ...result });
  } catch (error) { next(error); }
}

export async function getById(req, res, next) {
  try {
    const student = await studentService.getStudentById(req.params.id);
    res.json({ status: 'success', data: student });
  } catch (error) { next(error); }
}

export async function getProfile(req, res, next) {
  try {
    const student = await studentService.getStudentByUserId(req.user.id);
    res.json({ status: 'success', data: student });
  } catch (error) { next(error); }
}

export async function create(req, res, next) {
  try {
    const student = await studentService.createStudent(req.body);
    res.status(201).json({ status: 'success', data: student });
  } catch (error) { next(error); }
}

export async function update(req, res, next) {
  try {
    const student = await studentService.updateStudent(req.params.id, req.body);
    res.json({ status: 'success', data: student });
  } catch (error) { next(error); }
}

export async function getCourses(req, res, next) {
  try {
    const courses = await studentService.getStudentCourses(req.params.id, req.query.semesterId);
    res.json({ status: 'success', data: courses });
  } catch (error) { next(error); }
}

export async function getMyCourses(req, res, next) {
  try {
    const student = await studentService.getStudentByUserId(req.user.id);
    const courses = await studentService.getStudentCourses(student.id, req.query.semesterId);
    res.json({ status: 'success', data: courses });
  } catch (error) { next(error); }
}

export async function getTimetable(req, res, next) {
  try {
    const student = await studentService.getStudentByUserId(req.user.id);
    const timetable = await studentService.getStudentTimetable(student.id, req.query.semesterId);
    res.json({ status: 'success', data: timetable });
  } catch (error) { next(error); }
}

export async function getPayments(req, res, next) {
  try {
    const student = await studentService.getStudentByUserId(req.user.id);
    const payments = await studentService.getStudentPayments(student.id);
    res.json({ status: 'success', data: payments });
  } catch (error) { next(error); }
}

export async function completeProfile(req, res, next) {
  try {
    const student = await studentService.completeProfile(req.user.id, req.body);
    res.status(201).json({ status: 'success', data: student });
  } catch (error) { next(error); }
}
