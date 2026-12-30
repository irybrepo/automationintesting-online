import { z } from 'zod';

export const bookingDatesSchema = z.object({
  checkin: z.iso.date(),
  checkout: z.iso.date(),
});

export const bookingPayloadSchema = z.object({
  roomid: z.number().int(),
  firstname: z.string().min(3).max(18),
  lastname: z.string().min(3).max(30),
  depositpaid: z.boolean(),
  bookingdates: bookingDatesSchema,
  email: z.string().nullish(),
  phone: z.string().nullish(),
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
