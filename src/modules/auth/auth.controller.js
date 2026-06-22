import { asyncHandler } from '../../utils/asyncHandler.js';
import { ok, created } from '../../utils/response.js';
import env from '../../config/env.js';
import { authService } from './auth.service.js';

const REFRESH_COOKIE = 'vx_refresh';

// Refresh tokens live in an HTTP-only cookie (spec §7.1)
const refreshCookieOptions = {
  httpOnly: true,
  secure: env.isProd,
  sameSite: env.isProd ? 'none' : 'lax',
  path: '/api/auth',
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

const setRefreshCookie = (res, token) => res.cookie(REFRESH_COOKIE, token, refreshCookieOptions);

export const authController = {
  register: asyncHandler(async (req, res) => {
    const { user, tokens } = await authService.register(req.body);
    setRefreshCookie(res, tokens.refreshToken);
    created(res, { user, accessToken: tokens.accessToken }, 'Account created — check your email for a verification code');
  }),

  login: asyncHandler(async (req, res) => {
    const { user, tokens } = await authService.login(req.body);
    setRefreshCookie(res, tokens.refreshToken);
    ok(res, { user, accessToken: tokens.accessToken }, 'Logged in');
  }),

  refresh: asyncHandler(async (req, res) => {
    const token = req.cookies?.[REFRESH_COOKIE] || req.body?.refreshToken;
    const { tokens } = await authService.refresh(token);
    setRefreshCookie(res, tokens.refreshToken);
    ok(res, { accessToken: tokens.accessToken }, 'Token refreshed');
  }),

  logout: asyncHandler(async (_req, res) => {
    res.clearCookie(REFRESH_COOKIE, { ...refreshCookieOptions, maxAge: undefined });
    ok(res, null, 'Logged out');
  }),

  me: asyncHandler(async (req, res) => {
    ok(res, await authService.me(req.user.id));
  }),

  // ─── Email verification ───────────────────────────────────────────────
  sendVerification: asyncHandler(async (req, res) => {
    const data = await authService.sendEmailVerification(req.user.id);
    ok(res, data, 'Verification code sent');
  }),

  verifyEmail: asyncHandler(async (req, res) => {
    const user = await authService.verifyEmail(req.user.id, req.body.code);
    ok(res, { user }, 'Email verified');
  }),

  // ─── Forgot / reset password ──────────────────────────────────────────
  forgotPassword: asyncHandler(async (req, res) => {
    await authService.forgotPassword(req.body.email);
    ok(res, null, 'If that email is registered, a reset code is on its way');
  }),

  resetPassword: asyncHandler(async (req, res) => {
    const { user, tokens } = await authService.resetPassword(req.body);
    setRefreshCookie(res, tokens.refreshToken);
    ok(res, { user, accessToken: tokens.accessToken }, 'Password reset — you are now signed in');
  }),

  // ─── Google Sign-In ───────────────────────────────────────────────────
  google: asyncHandler(async (req, res) => {
    const { user, tokens } = await authService.googleLogin(req.body.credential);
    setRefreshCookie(res, tokens.refreshToken);
    ok(res, { user, accessToken: tokens.accessToken }, 'Signed in with Google');
  }),
};
