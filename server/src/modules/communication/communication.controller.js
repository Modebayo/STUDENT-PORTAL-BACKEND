import * as communicationService from './communication.service.js';

export async function listAnnouncements(req, res, next) {
  try {
    const result = await communicationService.listAnnouncements(
      { ...req.pagination, ...req.query },
      { audience: req.query.audience },
    );
    res.json({ status: 'success', ...result });
  } catch (error) { next(error); }
}

export async function getAnnouncementById(req, res, next) {
  try {
    const announcement = await communicationService.getAnnouncementById(req.params.id);
    res.json({ status: 'success', data: announcement });
  } catch (error) { next(error); }
}

export async function createAnnouncement(req, res, next) {
  try {
    const announcement = await communicationService.createAnnouncement({
      ...req.body,
      createdBy: req.user.id,
    });
    res.status(201).json({ status: 'success', data: announcement });
  } catch (error) { next(error); }
}

export async function updateAnnouncement(req, res, next) {
  try {
    const announcement = await communicationService.updateAnnouncement(req.params.id, req.body);
    res.json({ status: 'success', data: announcement });
  } catch (error) { next(error); }
}

export async function deleteAnnouncement(req, res, next) {
  try {
    const result = await communicationService.deleteAnnouncement(req.params.id);
    res.json({ status: 'success', data: result });
  } catch (error) { next(error); }
}

export async function getNotifications(req, res, next) {
  try {
    const result = await communicationService.getUserNotifications(
      req.user.id,
      { ...req.pagination, ...req.query },
      { unreadOnly: req.query.unreadOnly === 'true' },
    );
    res.json({ status: 'success', ...result });
  } catch (error) { next(error); }
}

export async function getUnreadCount(req, res, next) {
  try {
    const result = await communicationService.getUnreadCount(req.user.id);
    res.json({ status: 'success', data: result });
  } catch (error) { next(error); }
}

export async function markNotificationRead(req, res, next) {
  try {
    const notification = await communicationService.markNotificationRead(req.params.id, req.user.id);
    res.json({ status: 'success', data: notification });
  } catch (error) { next(error); }
}

export async function markAllNotificationsRead(req, res, next) {
  try {
    const result = await communicationService.markAllNotificationsRead(req.user.id);
    res.json({ status: 'success', data: result });
  } catch (error) { next(error); }
}

export async function deleteNotification(req, res, next) {
  try {
    const result = await communicationService.deleteNotification(req.params.id, req.user.id);
    res.json({ status: 'success', data: result });
  } catch (error) { next(error); }
}
