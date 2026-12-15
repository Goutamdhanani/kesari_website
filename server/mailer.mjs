import nodemailer from 'nodemailer';

let cachedTransporter = null;

export function isSmtpConfigured() {
  return Boolean(
    process.env.SMTP_HOST &&
      process.env.SMTP_USER &&
      process.env.SMTP_PASS,
  );
}

export function getMailer() {
  if (!isSmtpConfigured()) return null;
  if (cachedTransporter) return cachedTransporter;

  cachedTransporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: String(process.env.SMTP_SECURE || 'false').toLowerCase() === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  return cachedTransporter;
}

export async function sendStudioEmail({ to, subject, text, html, replyTo }) {
  const transporter = getMailer();
  if (!transporter) {
    return { ok: false, skipped: true, reason: 'SMTP not configured' };
  }

  const fromEmail = process.env.SMTP_FROM_EMAIL || 'ceo@thekesari.com';
  const fromName = process.env.SMTP_FROM_NAME || 'Kesari - The Memory Studio';

  const info = await transporter.sendMail({
    from: `"${fromName}" <${fromEmail}>`,
    to,
    subject,
    text,
    html,
    ...(replyTo ? { replyTo } : {}),
  });

  return { ok: true, messageId: info.messageId };
}
