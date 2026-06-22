import { OAuth2Client } from 'google-auth-library';
import ApiError from '../../utils/ApiError.js';
import env from '../../config/env.js';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../../utils/token.js';
import { generateOtp, hashOtp, compareOtp } from '../../utils/otp.js';
import {
  sendVerificationOtpEmail,
  sendPasswordResetOtpEmail,
} from '../../utils/mailer.js';
import { User } from '../users/user.model.js';
import { Otp } from './otp.model.js';

const googleClient = env.google.clientId ? new OAuth2Client(env.google.clientId) : null;

const issueTokens = (user) => {
  const payload = { id: user._id.toString(), role: user.role };
  return {
    accessToken: signAccessToken(payload),
    refreshToken: signRefreshToken(payload),
  };
};

// ─── OTP helpers ──────────────────────────────────────────────────────────
async function issueOtp(email, purpose) {
  // Only one active OTP per (email, purpose) — invalidate any previous ones.
  await Otp.deleteMany({ email, purpose });
  const code = generateOtp(env.otp.length);
  const codeHash = await hashOtp(code);
  const expiresAt = new Date(Date.now() + env.otp.expiresMin * 60 * 1000);
  await Otp.create({ email, codeHash, purpose, expiresAt });
  return code;
}

async function consumeOtp(email, code, purpose) {
  const record = await Otp.findOne({ email, purpose }).sort({ createdAt: -1 });
  if (!record) throw ApiError.badRequest('Code not found or already used. Request a new one.');

  if (record.expiresAt < new Date()) {
    await record.deleteOne();
    throw ApiError.badRequest('This code has expired. Request a new one.');
  }
  if (record.attempts >= env.otp.maxAttempts) {
    await record.deleteOne();
    throw ApiError.badRequest('Too many incorrect attempts. Request a new code.');
  }

  const matches = await compareOtp(code, record.codeHash);
  if (!matches) {
    record.attempts += 1;
    await record.save();
    throw ApiError.badRequest('Invalid code.');
  }

  await record.deleteOne();
  return true;
}

export const authService = {
  async register({ name, email, phone, password }) {
    const exists = await User.findOne({ email });
    if (exists) throw ApiError.conflict('An account with this email already exists');

    const user = new User({ name, email, phone, authProvider: 'local' });
    await user.setPassword(password);
    await user.save();

    // Fire off the email-verification OTP (non-blocking on email failures).
    try {
      const code = await issueOtp(email, 'email_verify');
      await sendVerificationOtpEmail(email, code, env.otp.expiresMin);
    } catch (err) {
      console.error('Failed to send verification email:', err.message);
    }

    return { user: user.toSafeJSON(), tokens: issueTokens(user) };
  },

  async login({ email, password }) {
    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user || !user.isActive) throw ApiError.unauthorized('Invalid credentials');

    const matches = await user.comparePassword(password);
    if (!matches) {
      // Give a clearer hint to users who only ever signed in with Google.
      if (!user.passwordHash && user.googleId) {
        throw ApiError.unauthorized('This account uses Google Sign-In. Continue with Google, or reset your password.');
      }
      throw ApiError.unauthorized('Invalid credentials');
    }

    return { user: user.toSafeJSON(), tokens: issueTokens(user) };
  },

  async refresh(refreshToken) {
    if (!refreshToken) throw ApiError.unauthorized('Refresh token required');
    let decoded;
    try {
      decoded = verifyRefreshToken(refreshToken);
    } catch {
      throw ApiError.unauthorized('Invalid or expired refresh token');
    }
    const user = await User.findById(decoded.id);
    if (!user || !user.isActive) throw ApiError.unauthorized('Account unavailable');
    return { tokens: issueTokens(user) };
  },

  async me(userId) {
    const user = await User.findById(userId);
    if (!user) throw ApiError.notFound('User not found');
    return user.toSafeJSON();
  },

  // ─── Email verification ───────────────────────────────────────────────
  async sendEmailVerification(userId) {
    const user = await User.findById(userId);
    if (!user) throw ApiError.notFound('User not found');
    if (user.isEmailVerified) throw ApiError.badRequest('Your email is already verified');

    const code = await issueOtp(user.email, 'email_verify');
    await sendVerificationOtpEmail(user.email, code, env.otp.expiresMin);
    return { email: user.email };
  },

  async verifyEmail(userId, code) {
    const user = await User.findById(userId);
    if (!user) throw ApiError.notFound('User not found');
    if (user.isEmailVerified) return user.toSafeJSON();

    await consumeOtp(user.email, code, 'email_verify');
    user.isEmailVerified = true;
    await user.save();
    return user.toSafeJSON();
  },

  // ─── Forgot / reset password ──────────────────────────────────────────
  async forgotPassword(email) {
    const user = await User.findOne({ email });
    // Always behave the same way to avoid leaking which emails are registered.
    if (user && user.isActive) {
      const code = await issueOtp(email, 'password_reset');
      try {
        await sendPasswordResetOtpEmail(email, code, env.otp.expiresMin);
      } catch (err) {
        console.error('Failed to send password-reset email:', err.message);
      }
    }
    return { email };
  },

  async resetPassword({ email, code, password }) {
    const user = await User.findOne({ email });
    if (!user) throw ApiError.badRequest('Invalid code.'); // generic — no enumeration

    await consumeOtp(email, code, 'password_reset');
    await user.setPassword(password);
    user.isEmailVerified = true; // proves control of the inbox
    await user.save();

    return { user: user.toSafeJSON(), tokens: issueTokens(user) };
  },

  // ─── Google Sign-In ───────────────────────────────────────────────────
  async googleLogin(credential) {
    if (!googleClient) throw ApiError.badRequest('Google Sign-In is not configured on the server');

    let payload;
    try {
      const ticket = await googleClient.verifyIdToken({
        idToken: credential,
        audience: env.google.clientId,
      });
      payload = ticket.getPayload();
    } catch {
      throw ApiError.unauthorized('Could not verify Google account. Please try again.');
    }

    const { sub: googleId, email, email_verified: emailVerified, name, picture } = payload || {};
    if (!email) throw ApiError.unauthorized('Google account did not provide an email');

    let user = await User.findOne({ $or: [{ googleId }, { email }] });

    if (!user) {
      // First time — create a verified, password-less account.
      user = await User.create({
        name: name || email.split('@')[0],
        email,
        googleId,
        avatar: picture,
        authProvider: 'google',
        isEmailVerified: Boolean(emailVerified),
      });
    } else {
      // Existing local account signing in with Google → link the identities.
      let changed = false;
      if (!user.googleId) { user.googleId = googleId; changed = true; }
      if (!user.avatar && picture) { user.avatar = picture; changed = true; }
      if (!user.isEmailVerified && emailVerified) { user.isEmailVerified = true; changed = true; }
      if (changed) await user.save();
    }

    if (!user.isActive) throw ApiError.unauthorized('Account unavailable');

    return { user: user.toSafeJSON(), tokens: issueTokens(user) };
  },
};
