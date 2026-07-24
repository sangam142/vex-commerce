import nodemailer from 'nodemailer';
import { env } from '../config/env';
import { logger } from '../config/logger';

const transporter = env.smtp.host
  ? nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.port === 465,
      auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.pass } : undefined,
    })
  : null;

export async function sendEmail(to: string, subject: string, html: string): Promise<void> {
  if (!transporter) {
    logger.info(`[email:console] to=${to} subject="${subject}"`);
    logger.debug(html);
    return;
  }
  await transporter.sendMail({ from: env.smtp.from, to, subject, html });
  logger.info(`[email:sent] to=${to} subject="${subject}"`);
}
