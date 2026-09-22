import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import path from 'path';
import { env } from './config/env';
import { errorHandler } from './middlewares/error.middleware';
import { logger } from './utils/logger';
import rateLimit from 'express-rate-limit';
import authRoutes from './routes/auth.routes';
import employeeRoutes from './routes/employee.routes';
import payrollRoutes from './routes/payroll.routes';
import attendanceRoutes from './routes/attendance.routes';
import leaveRoutes from './routes/leave.routes';
import settlementRoutes from './routes/settlement.routes';
import companyRoutes from './routes/company.routes';
import approvalsRoutes from './routes/approvals.routes';
import loanRoutes from './routes/loan.routes';
import expenseRoutes from './routes/expense.routes';
import deviceRoutes from './routes/device.routes';
import aiRoutes from './routes/ai.routes';
import dashboardRoutes from './routes/dashboard.routes';
import emailSettingsRouter from './routes/email-settings.routes';
import shiftRoutes from './routes/shift.routes';
import scheduleRoutes from './routes/schedule.routes';
import roleRoutes from './routes/role.routes';
import overtimeRoutes from './routes/overtime.routes';
import onboardingRoutes from './routes/onboarding.routes';
import essRoutes from './routes/ess.routes';
import performanceRoutes from './routes/performance.routes';
import offboardingRoutes from './routes/offboarding.routes';
import publicRoutes from './routes/public.routes';
import uploadRoutes from './routes/upload.routes';
import userRoutes from './routes/user.routes';
import { initExpiryCronJob } from './jobs/expiry-alert.job';
import { initDeviceSyncCronJob } from './jobs/device-sync.job';

const app = express();

// Middlewares
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));
app.use(cookieParser());
app.use(helmet({
  crossOriginOpenerPolicy: false,
  crossOriginEmbedderPolicy: false,
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'", "http://localhost:*", "ws://localhost:*"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      upgradeInsecureRequests: null,
    },
  },
}));
app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev', {
  stream: { write: (message) => logger.info(message.trim()) }
}));
app.use(cors({
  origin: env.CORS_ORIGIN,
  credentials: true
}));

// Favicon intercept
app.get('/favicon.ico', (req, res) => res.status(204).end());

// Health Check
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK', timestamp: new Date() });
});

// Public API Routes (No Auth Required)
app.use('/api/v1/public', publicRoutes);

// API Routes
// No alert unread count endpoint needed for now, handled via WS or we can add it later

// Rate Limiter for Auth Routes
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // limit each IP to 20 requests per windowMs
  message: 'Too many login attempts from this IP, please try again after 15 minutes',
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api/v1/auth', authLimiter, authRoutes);
app.use('/api/v1/employees', employeeRoutes);
app.use('/api/v1/payroll', payrollRoutes);
app.use('/api/v1/attendance', attendanceRoutes);
app.use('/api/v1/leaves', leaveRoutes);
app.use('/api/v1/settlements', settlementRoutes);
app.use('/api/v1/company', companyRoutes);
app.use('/api/v1/approvals', approvalsRoutes);
app.use('/api/v1/loans', loanRoutes);
app.use('/api/v1/expenses', expenseRoutes);
app.use('/api/v1/devices', deviceRoutes);
app.use('/api/v1/ai', aiRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);
app.use('/api/v1/settings/email', emailSettingsRouter);
app.use('/api/v1/shifts', shiftRoutes);
app.use('/api/v1/schedules', scheduleRoutes);
app.use('/api/v1/roles', roleRoutes);
app.use('/api/v1/overtime', overtimeRoutes);
app.use('/api/v1/onboarding', onboardingRoutes);
app.use('/api/v1/ess', essRoutes);
app.use('/api/v1/performance', performanceRoutes);
app.use('/api/v1/offboarding', offboardingRoutes);
app.use('/api/v1/upload', uploadRoutes);
app.use('/api/v1/users', userRoutes);

// Error Handling Middleware (must be the last middleware for API)
app.use(errorHandler);

// Serve uploaded files statically
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

// Serve static frontend files in production
if (env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../../dist')));
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../../dist/index.html'));
  });
}

// Initialize Background Jobs
initExpiryCronJob();
initDeviceSyncCronJob();

export default app;
