import { z } from 'zod';

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const bookingDatesSchema = z.object({
  checkin: z.string().regex(isoDateRegex, 'Expected YYYY-MM-DD date format'),
  checkout: z.string().regex(isoDateRegex, 'Expected YYYY-MM-DD date format'),
});

export const bookingPayloadSchema = z.object({
  roomid: z.number().int(),
  firstname: z.string().min(1),
  lastname: z.string().min(1),
  depositpaid: z.boolean(),
  bookingdates: bookingDatesSchema,
  email: z.string().optional(),
  phone: z.string().optional(),
});

export const bookingSchema = bookingPayloadSchema.extend({
  bookingid: z.number().int(),
});

export const bookingsListSchema = z.object({
  bookings: z.array(bookingSchema),
});

export const createBookingResponseSchema = z.object({
  bookingid: z.number().int(),
  booking: bookingSchema,
});

export type BookingDates = z.infer<typeof bookingDatesSchema>;
export type BookingPayload = z.infer<typeof bookingPayloadSchema>;
export type Booking = z.infer<typeof bookingSchema>;
export type BookingsList = z.infer<typeof bookingsListSchema>;
export type CreateBookingResponse = z.infer<typeof createBookingResponseSchema>;
