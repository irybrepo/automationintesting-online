import { faker } from '@faker-js/faker';
import { type RoomPayload, roomPayloadSchema } from '@schemas/index';

const ROOM_TYPES: ReadonlyArray<RoomPayload['type']> = [
  'Single',
  'Twin',
  'Double',
  'Family',
  'Suite',
];

const AVAILABLE_FEATURES: ReadonlyArray<string> = [
  'WiFi',
  'TV',
  'Radio',
  'Refreshments',
  'Safe',
  'Views',
];

export interface RoomFactoryOptions {
  workerIndex?: number;
  overrides?: Partial<RoomPayload>;
}

export function buildRoomPayload(options: RoomFactoryOptions = {}): RoomPayload {
  const workerPrefix = (options.workerIndex ?? 0) + 1;
  const uniqueSuffix = faker.number.int({ min: 100, max: 999 });

  const payload: RoomPayload = {
    roomName: `${workerPrefix}${uniqueSuffix}`,
    type: faker.helpers.arrayElement(ROOM_TYPES),
    accessible: faker.datatype.boolean(),
    description: faker.lorem.sentence({ min: 4, max: 8 }),
    features: faker.helpers.arrayElements(AVAILABLE_FEATURES, { min: 1, max: 4 }),
    roomPrice: faker.number.int({ min: 80, max: 350 }),
    ...options.overrides,
  };

  return roomPayloadSchema.parse(payload);
}
