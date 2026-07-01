import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import env from '../../config/env.js';
import { query, queryOne, transaction } from '../../config/database.js';
import { AppError, ConflictError, NotFoundError, UnauthorizedError } from '../../middleware/errorHandler.js';
import logger from '../../config/logger.js';

export async function registerUser({ email, password, firstName, lastName, phone, gender, dateOfBirth, address, roleId = 4 }) {
  return transaction(async (conn) => {
    const existing = await conn.execute('SELECT id FROM users WHERE email = ?', [email]);
    if (existing[0].length > 0) {
      throw new ConflictError('Email already registered');
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const [result] = await conn.execute(
      `INSERT INTO users (role_id, email, password_hash, first_name, last_name, phone, gender, date_of_birth, address)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [roleId, email, passwordHash, firstName, lastName, phone || null, gender || null, dateOfBirth || null, address || null],
    );

    const userId = result.insertId;
    const verificationToken = uuidv4();

    await conn.execute(
      `INSERT INTO email_verifications (user_id, token, type, expires_at)
       VALUES (?, ?, 'verify_email', DATE_ADD(NOW(), INTERVAL 24 HOUR))`,
      [userId, verificationToken],
    );

    // roleId 4 = student. Create a stub students row immediately so the student
    // can log in and be redirected to complete-profile correctly.
    // Without this, GET /students/profile throws 404 before the student ever reaches
    // the complete-profile screen, breaking the entire login flow.
    // matric_no gets a temp placeholder; completeProfile() will replace it.
    if (roleId === 4) {
      const tempMatric = 'TEMP-' + userId + '-' + Date.now();
      await conn.execute(
        'INSERT INTO students (user_id, matric_no, programme_id, current_level_id, status) VALUES (?, ?, NULL, NULL, ?)',
        [userId, tempMatric, 'active'],
      );
    }

    const user = await conn.execute(
      'SELECT id, email, first_name, last_name, role_id FROM users WHERE id = ?',
      [userId],
    );

    return {
      user: user[0][0],
      verificationToken,
    };
  });
}

export async function loginUser(email, password) {
  const user = await queryOne(
    `SELECT u.*, r.name as role_name
     FROM users u
     JOIN roles r ON u.role_id = r.id
     WHERE u.email = ? AND u.deleted_at IS NULL`,
    [email],
  );

  if (!user) {
    throw new UnauthorizedError('Invalid email or password');
  }

  if (!user.is_active) {
    throw new UnauthorizedError('Account is deactivated. Contact administrator.');
  }

  const isMatch = await bcrypt.compare(password, user.password_hash);
  if (!isMatch) {
    throw new UnauthorizedError('Invalid email or password');
  }

  await query('UPDATE users SET last_login_at = NOW() WHERE id = ?', [user.id]);

  const accessToken = generateAccessToken(user);
  const refreshToken = await generateRefreshToken(user.id);

  return {
    accessToken,
    refreshToken,
    user: {
      id: user.id,
      email: user.email,
      firstName: user.first_name,
      lastName: user.last_name,
      role: user.role_name,
      roleId: user.role_id,
    },
  };
}

export async function refreshAccessToken(refreshTokenStr) {
  const stored = await queryOne(
    `SELECT rt.*, u.is_active
     FROM refresh_tokens rt
     JOIN users u ON rt.user_id = u.id
     WHERE rt.token = ? AND rt.revoked = FALSE AND rt.expires_at > NOW()`,
    [refreshTokenStr],
  );

  if (!stored) {
    throw new UnauthorizedError('Invalid or expired refresh token');
  }

  if (!stored.is_active) {
    throw new UnauthorizedError('Account is deactivated');
  }

  await query('UPDATE refresh_tokens SET revoked = TRUE WHERE id = ?', [stored.id]);

  const user = await queryOne(
    `SELECT u.*, r.name as role_name
     FROM users u
     JOIN roles r ON u.role_id = r.id
     WHERE u.id = ?`,
    [stored.user_id],
  );

  const accessToken = generateAccessToken(user);
  const newRefreshToken = await generateRefreshToken(user.id);

  return {
    accessToken,
    refreshToken: newRefreshToken,
    user: {
      id: user.id,
      email: user.email,
      firstName: user.first_name,
      lastName: user.last_name,
      role: user.role_name,
      roleId: user.role_id,
    },
  };
}

export async function logoutUser(refreshTokenStr) {
  await query('UPDATE refresh_tokens SET revoked = TRUE WHERE token = ?', [refreshTokenStr]);
}

export async function verifyEmail(token) {
  const verification = await queryOne(
    `SELECT * FROM email_verifications
     WHERE token = ? AND type = 'verify_email' AND used_at IS NULL AND expires_at > NOW()`,
    [token],
  );

  if (!verification) {
    throw new AppError('Invalid or expired verification token', 400, 'INVALID_TOKEN');
  }

  return transaction(async (conn) => {
    await conn.execute('UPDATE users SET is_verified = TRUE WHERE id = ?', [verification.user_id]);
    await conn.execute('UPDATE email_verifications SET used_at = NOW() WHERE id = ?', [verification.id]);
  });
}

export async function requestPasswordReset(email) {
  const user = await queryOne('SELECT id FROM users WHERE email = ?', [email]);
  if (!user) {
    return { message: 'If the email exists, a reset link has been sent' };
  }

  const token = uuidv4();
  await query(
    `INSERT INTO email_verifications (user_id, token, type, expires_at)
     VALUES (?, ?, 'reset_password', DATE_ADD(NOW(), INTERVAL 1 HOUR))`,
    [user.id, token],
  );

  return { resetToken: token };
}

export async function resetPassword(token, newPassword) {
  const verification = await queryOne(
    `SELECT * FROM email_verifications
     WHERE token = ? AND type = 'reset_password' AND used_at IS NULL AND expires_at > NOW()`,
    [token],
  );

  if (!verification) {
    throw new AppError('Invalid or expired reset token', 400, 'INVALID_TOKEN');
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);

  return transaction(async (conn) => {
    await conn.execute('UPDATE users SET password_hash = ?, password_changed_at = NOW() WHERE id = ?',
      [passwordHash, verification.user_id]);
    await conn.execute('UPDATE email_verifications SET used_at = NOW() WHERE id = ?', [verification.id]);
    await conn.execute('UPDATE refresh_tokens SET revoked = TRUE WHERE user_id = ?', [verification.user_id]);
  });
}

export async function changePassword(userId, currentPassword, newPassword) {
  const user = await queryOne('SELECT password_hash FROM users WHERE id = ?', [userId]);
  if (!user) throw new NotFoundError('User');

  const isMatch = await bcrypt.compare(currentPassword, user.password_hash);
  if (!isMatch) {
    throw new AppError('Current password is incorrect', 400, 'INVALID_PASSWORD');
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  await query('UPDATE users SET password_hash = ?, password_changed_at = NOW() WHERE id = ?',
    [passwordHash, userId]);
  await query('UPDATE refresh_tokens SET revoked = TRUE WHERE user_id = ?', [userId]);
}

export async function getProfile(userId) {
  const user = await queryOne(
    `SELECT u.id, u.email, u.first_name, u.last_name, u.other_names, u.phone, u.gender,
            u.date_of_birth, u.address, u.avatar_url, u.is_verified, u.is_active, u.last_login_at,
            u.created_at, r.name as role_name
     FROM users u
     JOIN roles r ON u.role_id = r.id
     WHERE u.id = ?`,
    [userId],
  );

  if (!user) throw new NotFoundError('User');
  return user;
}

export async function updateProfile(userId, data) {
  const fields = [];
  const values = [];

  const allowedFields = ['first_name', 'last_name', 'other_names', 'phone', 'gender', 'date_of_birth', 'address', 'avatar_url'];

  for (const field of allowedFields) {
    if (data[field] !== undefined) {
      fields.push(`${field} = ?`);
      values.push(data[field]);
    }
  }

  if (fields.length === 0) return getProfile(userId);

  values.push(userId);
  await query(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, values);

  return getProfile(userId);
}

function generateAccessToken(user) {
  return jwt.sign(
    {
      userId: user.id,
      email: user.email,
      role: user.role_name || user.role,
      roleId: user.role_id,
    },
    env.JWT.SECRET,
    { expiresIn: env.JWT.EXPIRES_IN },
  );
}

async function generateRefreshToken(userId) {
  const token = uuidv4();
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7);

  await query(
    'INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES (?, ?, ?)',
    [userId, token, expiresAt],
  );

  return token;
}
