import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import morgan from 'morgan';
import { handleResendInboundWebhook } from './api/controllers/webhook.controller';
import { env } from './config/env';
import { errorMiddleware } from './middleware/error.middleware';

const app = express();

app.use(
  cors({
    origin: env.ORIGIN,
    credentials: true,
  }),
);
app.use(cookieParser());

// Resend inbound webhooks require the raw body for Svix signature verification.
app.post(
  '/api/webhooks/resend',
  express.raw({ type: 'application/json' }),
  handleResendInboundWebhook,
);

app.use(express.json());
app.use(morgan('dev'));

import authRouter from './api/routes/auth.routes';
import jobRouter from './api/routes/job.routes';
import assessmentRouter from './api/routes/assessment.routes';
import candidateRouter from './api/routes/candidate.routes';
import organizationRouter from './api/routes/organization.routes';
import scheduleRouter from './api/routes/schedule.routes';
import adminRouter from './api/routes/admin.routes';

// ROUTES_MOUNT_POINT
app.use('/api/auth', authRouter);
app.use('/api/admin', adminRouter);
app.use('/api/jobs', jobRouter);
app.use('/api/assessments', assessmentRouter);
app.use('/api/candidates', candidateRouter);
app.use('/api/organization', organizationRouter);
app.use('/api/schedule', scheduleRouter);

app.use(errorMiddleware);

export default app;
