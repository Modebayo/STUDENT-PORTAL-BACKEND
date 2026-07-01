import { validationResult } from 'express-validator';
import { ValidationError } from './errorHandler.js';

export function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const messages = errors.array().map((e) => e.msg);
    throw new ValidationError(messages.join('; '));
  }
  next();
}

export function paginate(req, res, next) {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const offset = (page - 1) * limit;
  const sortBy = req.query.sortBy || 'created_at';
  const sortOrder = req.query.sortOrder === 'asc' ? 'ASC' : 'DESC';
  const search = req.query.search || null;

  req.pagination = { page, limit, offset, sortBy, sortOrder, search };
  next();
}
