import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

/**
 * Single SMTP transport that works with either provider:
 *   - Gmail:  SMTP_HOST=smtp.gmail.com, SMTP_PORT=465, SMTP_USER=you@gmail.com, SMTP_PASS=<16-char App Password>
 *   - Resend: SMTP_HOST=smtp.resend.com, SMTP_PORT=465, SMTP_USER=resend, SMTP_PASS=<your Resend API key>
 * Both expose standard SMTP credentials, so no provider-specific SDK is needed.
 */
let transporter = null;

const getTransporter = () => {
  if (transporter) return transporter;

  if (!env.smtpHost || !env.smtpUser || !env.smtpPass) {
    return null; // not configured — caller should handle gracefully
  }

  transporter = nodemailer.createTransport({
    host: env.smtpHost,
    port: env.smtpPort,
    secure: env.smtpPort === 465, // true for 465, false for 587/others (STARTTLS)
    auth: { user: env.smtpUser, pass: env.smtpPass },
  });
  return transporter;
};

/**
 * Sends the password reset email. Throws if SMTP isn't configured or
 * the send fails — callers should catch and log, not expose raw
 * errors to the client (avoids leaking SMTP config details).
 */
export const sendPasswordResetEmail = async ({ to, name, resetUrl }) => {
  const t = getTransporter();
  if (!t) {
    throw new Error('Email service is not configured (missing SMTP env vars)');
  }

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px 24px;">
      <h2 style="color: #0F172A; margin-bottom: 8px;">Parolni tiklash / Восстановление пароля</h2>
      <p style="color: #475569; line-height: 1.6;">
        Salom ${name || ''},<br/>
        tezzPrava hisobingiz uchun parolni tiklash so'raldi. Quyidagi tugmani bosing:
      </p>
      <p style="color: #475569; line-height: 1.6;">
        Здравствуйте, ${name || ''}!<br/>
        Был запрошен сброс пароля для вашего аккаунта tezzPrava. Нажмите на кнопку ниже:
      </p>
      <a href="${resetUrl}" style="display: inline-block; background: #2563EB; color: #fff; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-weight: 600; margin: 16px 0;">
        Parolni tiklash / Сбросить пароль
      </a>
      <p style="color: #94A3B8; font-size: 13px; line-height: 1.6; margin-top: 24px;">
        Havola 1 soat davomida amal qiladi. Agar bu so'rovni siz yubormagan bo'lsangiz, bu xabarni e'tiborsiz qoldiring.<br/>
        Ссылка действительна 1 час. Если вы не запрашивали сброс пароля, просто проигнорируйте это письмо.
      </p>
    </div>
  `;

  await t.sendMail({
    from: env.smtpFrom || env.smtpUser,
    to,
    subject: "Parolni tiklash / Восстановление пароля — tezzPrava",
    html,
  });
};

/** Health check used at server boot to warn (not crash) if email isn't configured. */
export const isEmailConfigured = () => !!(env.smtpHost && env.smtpUser && env.smtpPass);