import { z } from 'zod';

export const reportEntrySchema = z.object({
  start: z.iso.date(),
  end: z.iso.date(),
  title: z.string(),
});

export const reportListSchema = z.object({
  report: z.array(reportEntrySchema),
});

export type ReportEntry = z.infer<typeof reportEntrySchema>;
export type ReportList = z.infer<typeof reportListSchema>;
