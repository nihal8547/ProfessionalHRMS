import { z } from 'zod';
import * as dotenv from 'dotenv';

dotenv.config();

const envSchema = z.object({
  PORT: z.string().default('5000'),
  DATABASE_URL: z.string().url(),
  JWT_ACCESS_SECRET: z.string().min(10),
  JWT_REFRESH_SECRET: z.string().min(10),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  // Web address used in emailed links
  APP_URL: z.string().url().default('https://hrms.webbea.qa'),
  // Password of the platform Super Admin (admin@webbea.qa), applied when the server starts
  SUPER_ADMIN_PASSWORD: z.union([z.literal(''), z.string().min(12)]).optional(),
  // Password of the staff app's test login (apptest@webbea.qa). Empty: the login is off
  TEST_STAFF_PASSWORD: z.union([z.literal(''), z.string().min(12)]).optional(),
  GEMINI_API_KEY: z.string().optional(),
  DEEPSEEK_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().default('gemini-flash-latest'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  console.error('Invalid environment variables:', parsedEnv.error.format());
  process.exit(1);
}

export const env = parsedEnv.data;
