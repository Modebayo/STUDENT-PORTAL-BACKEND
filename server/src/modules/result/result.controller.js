import * as resultService from './result.service.js';

export async function list(req, res, next) {
  try {
    const result = await resultService.listResults(req.pagination, {
      courseId: req.query.courseId,
      semesterId: req.query.semesterId,
      studentId: req.query.studentId,
      status: req.query.status,
    });
    res.json({ status: 'success', ...result });
  } catch (error) { next(error); }
}

export async function getById(req, res, next) {
  try {
    const result = await resultService.getResultById(req.params.id);
    res.json({ status: 'success', data: result });
  } catch (error) { next(error); }
}

export async function enterOrUpdateScore(req, res, next) {
  try {
    const { assessmentId, enrollmentId, score } = req.body;
    const result = await resultService.enterOrUpdateScore(assessmentId, enrollmentId, score, req.user.id);
    res.json({ status: 'success', data: result });
  } catch (error) { next(error); }
}

export async function submitResults(req, res, next) {
  try {
    const { courseId, semesterId } = req.body;
    const result = await resultService.submitResults(courseId, semesterId, req.user.id);
    res.json({ status: 'success', data: result });
  } catch (error) { next(error); }
}

export async function approveResult(req, res, next) {
  try {
    const result = await resultService.approveResult(req.params.id, req.user.id, req.body.comments);
    res.json({ status: 'success', data: result });
  } catch (error) { next(error); }
}

export async function generateTranscript(req, res, next) {
  try {
    const transcript = await resultService.generateTranscript(req.params.studentId);
    res.json({ status: 'success', data: transcript });
  } catch (error) { next(error); }
}

export async function generateResultSlip(req, res, next) {
  try {
    const slip = await resultService.generateResultSlip(req.params.enrollmentId);
    res.json({ status: 'success', data: slip });
  } catch (error) { next(error); }
}

export async function listAssessments(req, res, next) {
  try {
    const assessments = await resultService.getAssessments(req.query.courseId, req.query.semesterId);
    res.json({ status: 'success', data: assessments });
  } catch (error) { next(error); }
}

export async function createAssessment(req, res, next) {
  try {
    const assessment = await resultService.createAssessment(req.body);
    res.status(201).json({ status: 'success', data: assessment });
  } catch (error) { next(error); }
}

export async function updateAssessment(req, res, next) {
  try {
    const assessment = await resultService.updateAssessment(req.params.id, req.body);
    res.json({ status: 'success', data: assessment });
  } catch (error) { next(error); }
}

export async function deleteAssessment(req, res, next) {
  try {
    await resultService.deleteAssessment(req.params.id);
    res.json({ status: 'success', message: 'Assessment deleted successfully' });
  } catch (error) { next(error); }
}

export async function getGradeDefinitions(req, res, next) {
  try {
    const grades = await resultService.getGradeDefinitions();
    res.json({ status: 'success', data: grades });
  } catch (error) { next(error); }
}
