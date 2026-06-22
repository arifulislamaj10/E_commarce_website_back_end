import dotenv from 'dotenv';

dotenv.config();

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 5000),
  clientOrigins: (process.env.CLIENT_ORIGINS || 'http://localhost:3000')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/velourax',
  useMemoryDb: String(process.env.USE_MEMORY_DB).toLowerCase() === 'true',
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET || 'dev-access-secret',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'dev-refresh-secret',
    accessExpires: process.env.JWT_ACCESS_EXPIRES || '15m',
    refreshExpires: process.env.JWT_REFRESH_EXPIRES || '7d',
  },
  rateLimit: {
    windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS || 60000),
    max: Number(process.env.RATE_LIMIT_MAX || 100),
  },

  // Public URL of the storefront — used in password-reset / verification emails.
  frontendUrl: (process.env.FRONTEND_URL || process.env.CLIENT_ORIGINS || 'http://localhost:3000')
    .split(',')[0]
    .trim(),

  // SMTP for transactional email (OTP, password reset). When host/user are blank,
  // the mailer falls back to logging emails to the console (dev — works out of the box).
  email: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT || 587),
    secure: String(process.env.SMTP_SECURE).toLowerCase() === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.MAIL_FROM || 'VelouraX <no-reply@velourax.com>',
  },

  // Google Sign-In — same OAuth 2.0 Web Client ID on backend (audience) and frontend.
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID || '',
  },

  // One-time passwords (email verification + password reset)
  otp: {
    length: Number(process.env.OTP_LENGTH || 6),
    expiresMin: Number(process.env.OTP_EXPIRES_MIN || 10),
    maxAttempts: Number(process.env.OTP_MAX_ATTEMPTS || 5),
  },

  isProd: (process.env.NODE_ENV || 'development') === 'production',
};

export default env;
