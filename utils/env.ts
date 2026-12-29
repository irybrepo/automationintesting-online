import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ quiet: true });

const required = (name: string) =>
  z.string({ error: `${name} is required` }).refine((v) => v.trim() !== '', `${name} is required`);

const envSchema = z.object({
  BASE_URL: z.url({
    protocol: /^https?$/,
    error: (issue) =>
      issue.input === undefined ? 'BASE_URL is required' : 'BASE_URL must be an http(s) URL',
  }),
  ADMIN_USERNAME: required('ADMIN_USERNAME'),
  ADMIN_PASSWORD: required('ADMIN_PASSWORD'),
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
