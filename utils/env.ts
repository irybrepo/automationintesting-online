import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ quiet: true });

const envSchema = z.object({
  BASE_URL: z.url('BASE_URL must be a valid URL'),
  ADMIN_USERNAME: z.string().trim().min(1, 'ADMIN_USERNAME is required'),
  ADMIN_PASSWORD: z.string().trim().min(1, 'ADMIN_PASSWORD is required'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues
    .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
    .join('; ');
  throw new Error(`Invalid environment configuration: ${issues}`);
}

export const env = {
  baseUrl: parsed.data.BASE_URL,
  adminUsername: parsed.data.ADMIN_USERNAME,
  adminPassword: parsed.data.ADMIN_PASSWORD,
} as const;

export type EnvConfig = typeof env;
