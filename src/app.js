import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';

import env from './config/env.js';
import apiRoutes from './routes/index.js';
import { notFound, errorHandler } from './middlewares/error.js';

const app = express();

// Security headers (spec §7.2)
app.use(helmet());

// Build CORS matchers from CLIENT_ORIGINS. Entries may use "*" wildcards,
// e.g. "https://*.vercel.app" matches every Vercel preview/production deploy.
const originMatchers = env.clientOrigins.map((pattern) => {
  if (!pattern.includes('*')) return (o) => o === pattern;
  const rx = new RegExp('^' + pattern.replace(/[.]/g, '\\.').replace(/\*/g, '[^.]+') + '$');
  return (o) => rx.test(o);
});
const isOriginAllowed = (origin) => originMatchers.some((m) => m(origin));

app.use(
  cors({
    origin(origin, cb) {
      // allow same-origin / curl (no origin) and whitelisted client origins
      if (!origin || isOriginAllowed(origin)) return cb(null, true);
      // Deny quietly (no CORS headers) instead of throwing a 500 — a blocked
      // browser origin is not a server error.
      if (!env.isProd) console.warn(`⚠️  CORS: blocked origin ${origin}`);
      cb(null, false);
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
if (!env.isProd) app.use(morgan('dev'));

// Rate limiting: 100 req/min per IP (spec §7.2)
app.use(
  '/api',
  rateLimit({
    windowMs: env.rateLimit.windowMs,
    max: env.rateLimit.max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Too many requests, please slow down.' },
  })
);

// Health check endpoint (used by deployment, spec §9.2)
app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'velourax-api' }));

app.use('/api', apiRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
