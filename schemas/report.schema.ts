import { z } from 'zod';

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const reportEntrySchema = z.object({
  start: z.string().regex(isoDateRegex, 'Expected YYYY-MM-DD date format'),
  end: z.string().regex(isoDateRegex, 'Expected YYYY-MM-DD date format'),
  title: z.string(),
});

export const reportListSchema = z.object({
  report: z.array(reportEntrySchema),
});

export type ReportEntry = z.infer<typeof reportEntrySchema>;
export type ReportList = z.infer<typeof reportListSchema>;
