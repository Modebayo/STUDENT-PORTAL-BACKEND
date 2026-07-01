import nodemailer from 'nodemailer';
import env from '../../config/env.js';
import logger from '../../config/logger.js';

let transporter = null;

function getTransporter() {
  if (!transporter && env.SMTP.HOST) {
    transporter = nodemailer.createTransport({
      host: env.SMTP.HOST,
      port: env.SMTP.PORT,
      secure: env.SMTP.PORT === 465,
      auth: { user: env.SMTP.USER, pass: env.SMTP.PASS },
    });
  }
  return transporter;
}

export async function sendEmail({ to, subject, text, html }) {
  const t = getTransporter();
  if (!t) {
    logger.warn('SMTP not configured. Email not sent.');
    return { message: 'Email service not configured' };
  }
  try {
    await t.sendMail({ from: env.SMTP.FROM, to, subject, text, html });
    logger.info(`Email sent to ${to}: ${subject}`);
    return { message: 'Email sent successfully' };
  } catch (error) {
    logger.error('Email send failed:', error);
    throw error;
  }
}

export async function sendWelcomeEmail(user) {
  return sendEmail({
    to: user.email,
    subject: 'Welcome to Excel Heights University Portal',
    html: `<h1>Welcome ${user.firstName}!</h1><p>Your portal account has been created.</p>`
  });
}

export async function sendPasswordResetEmail(user, resetToken) {
  const resetUrl = `${env.CORS_ORIGIN}/reset-password/${resetToken}`;
  return sendEmail({
    to: user.email,
    subject: 'Password Reset - Excel Heights University',
    html: `<h1>Password Reset</h1><p>Click <a href="${resetUrl}">here</a> to reset your password.</p>`
  });
}

export async function sendVerificationEmail(user, token) {
  const verifyUrl = `${env.CORS_ORIGIN}/verify-email/${token}`;
  return sendEmail({
    to: user.email,
    subject: 'Verify Your Email - Excel Heights University',
    html: `<h1>Email Verification</h1><p>Click <a href="${verifyUrl}">here</a> to verify your email.</p>`
  });
}
