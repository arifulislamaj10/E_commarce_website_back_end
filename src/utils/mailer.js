import nodemailer from 'nodemailer';
import env from '../config/env.js';

let cachedTransporter;

function getTransporter() {
  if (cachedTransporter !== undefined) return cachedTransporter;

  if (env.email.host && env.email.user) {
    cachedTransporter = nodemailer.createTransport({
      host: env.email.host,
      port: env.email.port,
      secure: env.email.secure, // true for 465, false for 587/STARTTLS
      auth: { user: env.email.user, pass: env.email.pass },
    });
  } else {
    // No SMTP configured → dev fallback (log to console instead of sending).
    cachedTransporter = null;
  }
  return cachedTransporter;
}

/**
 * Send a transactional email. In dev (no SMTP configured) the message — including
 * any OTP code — is printed to the server console so flows are testable end-to-end.
 */
export async function sendMail({ to, subject, html, text }) {
  const transporter = getTransporter();

  if (!transporter) {
    console.log('\n📧 [DEV MAILER] SMTP not configured — email NOT sent. Preview below:');
    console.log(`   To:      ${to}`);
    console.log(`   Subject: ${subject}`);
    console.log(`   ${(text || '').replace(/\n/g, '\n   ')}\n`);
    return { dev: true, accepted: [to] };
  }

  return transporter.sendMail({ from: env.email.from, to, subject, html, text });
}

const brandShell = (title, body) => `
  <div style="font-family:Inter,Arial,sans-serif;max-width:480px;margin:0 auto;background:#ffffff;border:1px solid #eee;border-radius:12px;overflow:hidden">
    <div style="background:#111827;padding:24px;text-align:center">
      <span style="font-size:22px;font-weight:700;color:#fff;letter-spacing:.5px">Veloura<span style="color:#D4AF37">X</span></span>
    </div>
    <div style="padding:32px 28px;color:#1f2937">
      <h2 style="margin:0 0 12px;font-size:18px">${title}</h2>
      ${body}
      <p style="margin-top:28px;font-size:12px;color:#9ca3af">If you didn't request this, you can safely ignore this email.</p>
    </div>
  </div>`;

const otpBlock = (code) => `
  <div style="text-align:center;margin:24px 0">
    <span style="display:inline-block;font-size:30px;font-weight:700;letter-spacing:8px;color:#111827;background:#f7f5ef;border:1px solid #e7e1cf;border-radius:10px;padding:14px 22px">${code}</span>
  </div>`;

/** Email-verification OTP. */
export function sendVerificationOtpEmail(to, code, expiresMin) {
  const text = `Your VelouraX verification code is ${code}. It expires in ${expiresMin} minutes.`;
  return sendMail({
    to,
    subject: 'Verify your VelouraX email',
    text,
    html: brandShell(
      'Confirm your email address',
      `<p style="font-size:14px;line-height:1.6">Use the code below to verify your email and activate your account.</p>
       ${otpBlock(code)}
       <p style="font-size:13px;color:#6b7280;text-align:center">This code expires in ${expiresMin} minutes.</p>`
    ),
  });
}

/** Password-reset OTP. */
export function sendPasswordResetOtpEmail(to, code, expiresMin) {
  const text = `Your VelouraX password reset code is ${code}. It expires in ${expiresMin} minutes.`;
  return sendMail({
    to,
    subject: 'Reset your VelouraX password',
    text,
    html: brandShell(
      'Reset your password',
      `<p style="font-size:14px;line-height:1.6">We received a request to reset your password. Enter the code below to choose a new one.</p>
       ${otpBlock(code)}
       <p style="font-size:13px;color:#6b7280;text-align:center">This code expires in ${expiresMin} minutes.</p>`
    ),
  });
}
