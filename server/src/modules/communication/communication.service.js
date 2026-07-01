import { query, queryOne, transaction } from '../../config/database.js';
import { AppError, NotFoundError, ForbiddenError } from '../../middleware/errorHandler.js';
import { paginatedResponse } from '../../utils/helpers.js';

export async function listAnnouncements({ page, limit, offset, sortBy, sortOrder }, { audience }) {
  let where = 'WHERE a.is_active = TRUE';
  const params = [];

  if (audience) {
    where += ' AND (a.audience = ? OR a.audience = "all")';
    params.push(audience);
  }

  const countResult = await query(
    `SELECT COUNT(*) as total FROM announcements a ${where}`, params,
  );
  const total = countResult[0].total;

  const rows = await query(
    `SELECT a.*,
            CONCAT(u.first_name, ' ', u.last_name) as created_by_name,
            p.name as programme_name,
            l.name as level_name
     FROM announcements a
     LEFT JOIN users u ON a.created_by = u.id
     LEFT JOIN programmes p ON a.programme_id = p.id
     LEFT JOIN levels l ON a.level_id = l.id
     ${where}
     ORDER BY a.is_pinned DESC, a.${['title','created_at'].includes(sortBy) ? sortBy : 'created_at'} ${sortOrder}
     LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  );

  return paginatedResponse(rows, total, page, limit);
}

export async function getAnnouncementById(id) {
  const announcement = await queryOne(
    `SELECT a.*,
            CONCAT(u.first_name, ' ', u.last_name) as created_by_name,
            p.name as programme_name,
            l.name as level_name
     FROM announcements a
     LEFT JOIN users u ON a.created_by = u.id
     LEFT JOIN programmes p ON a.programme_id = p.id
     LEFT JOIN levels l ON a.level_id = l.id
     WHERE a.id = ? AND a.is_active = TRUE`,
    [id],
  );
  if (!announcement) throw new NotFoundError('Announcement');
  return announcement;
}

export async function createAnnouncement(data) {
  const result = await query(
    `INSERT INTO announcements (title, content, audience, programme_id, level_id, created_by, is_pinned)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [data.title, data.content, data.audience || 'all', data.programmeId || null, data.levelId || null, data.createdBy, data.isPinned ? 1 : 0],
  );
  return getAnnouncementById(result.insertId);
}

export async function updateAnnouncement(id, data) {
  const announcement = await queryOne('SELECT id FROM announcements WHERE id = ? AND is_active = TRUE', [id]);
  if (!announcement) throw new NotFoundError('Announcement');

  const fields = [];
  const values = [];

  if (data.title !== undefined) { fields.push('title = ?'); values.push(data.title); }
  if (data.content !== undefined) { fields.push('content = ?'); values.push(data.content); }
  if (data.audience !== undefined) { fields.push('audience = ?'); values.push(data.audience); }
  if (data.programmeId !== undefined) { fields.push('programme_id = ?'); values.push(data.programmeId); }
  if (data.levelId !== undefined) { fields.push('level_id = ?'); values.push(data.levelId); }
  if (data.isPinned !== undefined) { fields.push('is_pinned = ?'); values.push(data.isPinned ? 1 : 0); }

  if (fields.length > 0) {
    values.push(id);
    await query(`UPDATE announcements SET ${fields.join(', ')} WHERE id = ?`, values);
  }

  return getAnnouncementById(id);
}

export async function deleteAnnouncement(id) {
  const announcement = await queryOne('SELECT id FROM announcements WHERE id = ? AND is_active = TRUE', [id]);
  if (!announcement) throw new NotFoundError('Announcement');

  // soft-delete via is_active (announcements has no deleted_at column)
  await query('UPDATE announcements SET is_active = FALSE WHERE id = ?', [id]);
  return { message: 'Announcement deleted successfully' };
}

export async function sendNotification(userId, title, message, type, referenceType, referenceId) {
  // notifications type ENUM: 'info','warning','success','error'
  const validType = ['info', 'warning', 'success', 'error'].includes(type) ? type : 'info';
  const result = await query(
    `INSERT INTO notifications (user_id, title, message, type, reference_type, reference_id)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [userId, title, message, validType, referenceType || null, referenceId || null],
  );
  return queryOne('SELECT * FROM notifications WHERE id = ?', [result.insertId]);
}

export async function getUserNotifications(userId, { page, limit, offset }, { unreadOnly }) {
  let where = 'WHERE n.user_id = ?';
  const params = [userId];

  if (unreadOnly) {
    where += ' AND n.is_read = FALSE';
  }

  const countResult = await query(
    `SELECT COUNT(*) as total FROM notifications n ${where}`, params,
  );
  const total = countResult[0].total;

  const rows = await query(
    `SELECT n.* FROM notifications n ${where}
     ORDER BY n.created_at DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  );

  return paginatedResponse(rows, total, page, limit);
}

export async function markNotificationRead(notificationId, userId) {
  const notification = await queryOne(
    'SELECT id FROM notifications WHERE id = ? AND user_id = ?',
    [notificationId, userId],
  );
  if (!notification) throw new NotFoundError('Notification');

  await query('UPDATE notifications SET is_read = TRUE, read_at = NOW() WHERE id = ?', [notificationId]);
  return queryOne('SELECT * FROM notifications WHERE id = ?', [notificationId]);
}

export async function markAllNotificationsRead(userId) {
  await query(
    'UPDATE notifications SET is_read = TRUE, read_at = NOW() WHERE user_id = ? AND is_read = FALSE',
    [userId],
  );
  return { message: 'All notifications marked as read' };
}

export async function getUnreadCount(userId) {
  const result = await queryOne(
    'SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND is_read = FALSE',
    [userId],
  );
  return { unreadCount: result.count };
}

export async function deleteNotification(id, userId) {
  const notification = await queryOne(
    'SELECT id FROM notifications WHERE id = ? AND user_id = ?',
    [id, userId],
  );
  if (!notification) throw new NotFoundError('Notification');

  await query('DELETE FROM notifications WHERE id = ?', [id]);
  return { message: 'Notification deleted successfully' };
}
