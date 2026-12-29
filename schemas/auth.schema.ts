import { z } from 'zod';

export const loginRequestSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

export const tokenPayloadSchema = z.object({
  token: z.string().min(1),
});

export type LoginRequest = z.infer<typeof loginRequestSchema>;
export type TokenPayload = z.infer<typeof tokenPayloadSchema>;
