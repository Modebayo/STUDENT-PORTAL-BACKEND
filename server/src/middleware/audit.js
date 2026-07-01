import { query } from '../config/database.js';
import logger from '../config/logger.js';

export function auditLog(action) {
  return async (req, res, next) => {
    const originalJson = res.json.bind(res);
    res.json = function (body) {
      if (res.statusCode < 400) {
        const entityType = req.baseUrl.split('/').pop();
        const entityId = req.params.id || body?.data?.id || null;

        logAudit({
          userId: req.user?.id,
          action,
          entityType,
          entityId,
          oldValues: req.originalBody || null,
          newValues: body?.data || body,
          ipAddress: req.ip,
          userAgent: req.get('User-Agent'),
        }).catch((err) => logger.error('Audit log failed:', err));
      }
      return originalJson(body);
    };
    next();
  };
}

export async function logAudit({ userId, action, entityType, entityId, oldValues, newValues, ipAddress, userAgent }) {
  try {
    await query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, old_values, new_values, ip_address, user_agent)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId || null,
        action,
        entityType || null,
        entityId || null,
        oldValues ? JSON.stringify(oldValues) : null,
        newValues ? JSON.stringify(newValues) : null,
        ipAddress || null,
        userAgent || null,
      ],
    );
  } catch (error) {
    logger.error('Failed to create audit log:', error);
  }
}
