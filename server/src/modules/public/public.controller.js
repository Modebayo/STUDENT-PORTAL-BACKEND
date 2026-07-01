import * as publicService from './public.service.js';

export async function submitContact(req, res, next) {
  try {
    const result = await publicService.submitContact(req.body);
    res.json({ status: 'success', data: result });
  } catch (error) { next(error); }
}

export async function getProgrammes(req, res, next) {
  try {
    const programmes = await publicService.getPublicProgrammes();
    res.json({ status: 'success', data: programmes });
  } catch (error) { next(error); }
}

export async function getProgrammeById(req, res, next) {
  try {
    const programme = await publicService.getPublicProgrammeById(req.params.id);
    if (!programme) return res.status(404).json({ status: 'error', message: 'Programme not found' });
    res.json({ status: 'success', data: programme });
  } catch (error) { next(error); }
}

export async function getCourses(req, res, next) {
  try {
    const courses = await publicService.getPublicCourses(req.query.programmeId, req.query.levelId);
    res.json({ status: 'success', data: courses });
  } catch (error) { next(error); }
}

export async function getStats(req, res, next) {
  try {
    const stats = await publicService.getPublicStats();
    res.json({ status: 'success', data: stats });
  } catch (error) { next(error); }
}

export async function getDepartments(req, res, next) {
  try {
    const departments = await publicService.getPublicDepartments();
    res.json({ status: 'success', data: departments });
  } catch (error) { next(error); }
}

export async function getAnnouncements(req, res, next) {
  try {
    const announcements = await publicService.getPublicAnnouncements();
    res.json({ status: 'success', data: announcements });
  } catch (error) { next(error); }
}
