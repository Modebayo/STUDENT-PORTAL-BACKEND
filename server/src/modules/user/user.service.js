import bcrypt from 'bcryptjs';
import { query, queryOne, transaction } from '../../config/database.js';
import { NotFoundError, ConflictError } from '../../middleware/errorHandler.js';
import { paginatedResponse } from '../../utils/helpers.js';

export async function listUsers({ page, limit, offset, sortBy, sortOrder, search, roleId }) {
  let where = 'WHERE u.deleted_at IS NULL';
  const params = [];

  if (roleId) {
    where += ' AND u.role_id = ?';
    params.push(roleId);
  }

  if (search) {
    where += ' AND (u.first_name LIKE ? OR u.last_name LIKE ? OR u.email LIKE ?)';
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }

  const countResult = await query(
    `SELECT COUNT(*) as total FROM users u ${where}`, params,
  );
  const total = countResult[0].total;

  const allowedSorts = ['created_at', 'first_name', 'last_name', 'email', 'last_login_at'];
  const sort = allowedSorts.includes(sortBy) ? sortBy : 'created_at';

  const rows = await query(
    `SELECT u.id, u.email, u.first_name, u.last_name, u.phone, u.gender, u.is_verified,
            u.is_active, u.last_login_at, u.created_at, r.name as \`role\`, r.id as role_id
     FROM users u
     JOIN roles r ON u.role_id = r.id
     ${where}
     ORDER BY u.${sort} ${sortOrder}
     LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  );

  return paginatedResponse(rows, total, page, limit);
}

export async function getUserById(userId) {
  const user = await queryOne(
    `SELECT u.id, u.email, u.first_name, u.last_name, u.other_names, u.phone, u.gender,
            u.date_of_birth, u.address, u.avatar_url, u.is_verified, u.is_active,
            u.last_login_at, u.created_at, u.updated_at, r.name as \`role\`, r.id as role_id
     FROM users u
     JOIN roles r ON u.role_id = r.id
     WHERE u.id = ? AND u.deleted_at IS NULL`,
    [userId],
  );

  if (!user) throw new NotFoundError('User');
  return user;
}

export async function createUser(data) {
  const existing = await queryOne('SELECT id FROM users WHERE email = ?', [data.email]);
  if (existing) throw new ConflictError('Email already in use');

  const passwordHash = await bcrypt.hash(data.password || 'password123', 12);

  const result = await query(
    `INSERT INTO users (role_id, email, password_hash, first_name, last_name, other_names, phone, gender, date_of_birth, address, is_verified, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.roleId || 4,
      data.email,
      passwordHash,
      data.firstName,
      data.lastName,
      data.otherNames || null,
      data.phone || null,
      data.gender || null,
      data.dateOfBirth || null,
      data.address || null,
      data.isVerified || false,
      data.isActive !== false,
    ],
  );

  return getUserById(result.insertId);
}

export async function updateUser(userId, data) {
  const user = await queryOne('SELECT id FROM users WHERE id = ? AND deleted_at IS NULL', [userId]);
  if (!user) throw new NotFoundError('User');

  const fields = [];
  const values = [];

  const fieldMap = {
    firstName: 'first_name',
    lastName: 'last_name',
    otherNames: 'other_names',
    phone: 'phone',
    gender: 'gender',
    dateOfBirth: 'date_of_birth',
    address: 'address',
    isActive: 'is_active',
    isVerified: 'is_verified',
    roleId: 'role_id',
  };

  for (const [key, field] of Object.entries(fieldMap)) {
    if (data[key] !== undefined) {
      fields.push(`${field} = ?`);
      values.push(data[key]);
    }
  }

  if (fields.length === 0) return getUserById(userId);

  values.push(userId);
  await query(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, values);

  return getUserById(userId);
}

export async function deleteUser(userId) {
  const user = await queryOne('SELECT id FROM users WHERE id = ? AND deleted_at IS NULL', [userId]);
  if (!user) throw new NotFoundError('User');

  await query('UPDATE users SET deleted_at = NOW(), is_active = FALSE WHERE id = ?', [userId]);
}

export async function getRoles() {
  return query('SELECT id, name, description FROM roles ORDER BY name');
}
