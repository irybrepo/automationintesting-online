import { z } from 'zod';

export const roomPayloadSchema = z.object({
  roomName: z.string().min(1),
  type: z.string().min(1),
  accessible: z.boolean(),
  image: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  features: z.array(z.string()),
  roomPrice: z.number(),
});

export const roomSchema = roomPayloadSchema.extend({
  roomid: z.number().int(),
});

export const roomsListSchema = z.object({
  rooms: z.array(roomSchema),
});

export type RoomPayload = z.infer<typeof roomPayloadSchema>;
export type Room = z.infer<typeof roomSchema>;
export type RoomsList = z.infer<typeof roomsListSchema>;
