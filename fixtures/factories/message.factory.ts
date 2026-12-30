import { faker } from '@faker-js/faker';
import { type MessagePayload, messagePayloadSchema } from '@schemas/index';

export function buildMessagePayload(overrides: Partial<MessagePayload> = {}): MessagePayload {
  const payload: MessagePayload = {
    name: `${faker.person.firstName()} ${faker.person.lastName()}`,
    email: faker.internet.email(),
    phone: faker.string.numeric({ length: 11 }),
    subject: faker.lorem.sentence({ min: 2, max: 4 }).slice(0, 40),
    description: faker.lorem.paragraph({ min: 1, max: 2 }).slice(0, 150),
    ...overrides,
  };

  return messagePayloadSchema.parse(payload);
}
