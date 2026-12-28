import * as dotenv from 'dotenv';
dotenv.config(); // ✅ MUST be first — loads .env before any other module reads process.env

import app from './app';
import { env } from './config/env';
import { logger } from './utils/logger';
import { prisma } from './lib/prisma';
import { SaasService } from './services/saas.service';
import { setUpTestLogin } from './services/test-login.service';

/** A deploy starts the server a moment before it updates the database tables, so the first try can fail. */
const prepareTestLogin = async (triesLeft = 5): Promise<void> => {
  try {
    await SaasService.seedDefaultPlans();
    await setUpTestLogin();
  } catch (error) {
    if (triesLeft <= 1) return void logger.error('Error setting up the test login:', error);
    setTimeout(() => prepareTestLogin(triesLeft - 1), 30_000).unref();
  }
};

const startServer = () => {
  try {
    const server = app.listen(env.PORT, () => {
      logger.info(`Server is running on port ${env.PORT}`);
      SaasService.seedDefaultPlans().catch((e) => logger.error('Error seeding SaaS plans:', e));
      SaasService.seedSuperAdmin().catch((e) => logger.error('Error seeding Super Admin:', e));
      prepareTestLogin();
    });

    const shutdown = async (signal: string) => {
      logger.info(`${signal} signal received: closing HTTP server and database connections...`);
      server.close(async () => {
        logger.info('HTTP server closed.');
        try {
          await prisma.$disconnect();
          logger.info('Database pool disconnected.');
          process.exit(0);
        } catch (err) {
          logger.error('Error disconnecting database pool:', err);
          process.exit(1);
        }
      });

      // Force shutdown after 10s if hanging
      setTimeout(() => {
        logger.error('Graceful shutdown timeout exceeded. Forcing exit.');
        process.exit(1);
      }, 10000).unref();
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
