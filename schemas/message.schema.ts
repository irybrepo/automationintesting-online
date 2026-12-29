import { z } from 'zod';

export const messagePayloadSchema = z.object({
  name: z.string().min(1),
  email: z.string().min(1),
  phone: z.string().min(1),
  subject: z.string().min(1),
  description: z.string().min(1),
});

export const messageDetailSchema = messagePayloadSchema.extend({
  messageid: z.number().int(),
});

export const messageSummarySchema = z.object({
  id: z.number().int(),
  name: z.string(),
  subject: z.string(),
  read: z.boolean(),
});

export const messagesListSchema = z.object({
  messages: z.array(messageSummarySchema),
});

export type MessagePayload = z.infer<typeof messagePayloadSchema>;
export type MessageDetail = z.infer<typeof messageDetailSchema>;
export type MessageSummary = z.infer<typeof messageSummarySchema>;
export type MessagesList = z.infer<typeof messagesListSchema>;
