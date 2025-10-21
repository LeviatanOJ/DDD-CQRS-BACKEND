import { Controller, Logger } from '@nestjs/common';
import {
  Ctx,
  KafkaContext,
  MessagePattern,
  Payload,
} from '@nestjs/microservices';
import { KAFKA_TOPICS } from '../../common/kafka-topics';
import { ProjectionRepository } from '../infrastructure/projection.repository';

type BaseEvent<T> = {
  eventId: string;
  timestamp: string;
  aggregateId: string; // user id
  data: T;
  traceId?: string;
};

type UserCreated = {
  id: string;
  email: string;
  name: string;
  status: string;
  createdAt: string;
};

type UserUpdated = {
  id: string;
  email?: string;
  name?: string;
  status?: string;
  updatedAt?: string;
};

type UserDeleted = { id: string };

@Controller()
export class ProjectionHandlers {
  private readonly log = new Logger(ProjectionHandlers.name);

  constructor(private readonly projection: ProjectionRepository) {}

  @MessagePattern(KAFKA_TOPICS.EVT.CREATED)
  async onCreated(
    @Payload() evt: BaseEvent<UserCreated>,
    @Ctx() _ctx: KafkaContext,
  ) {
    // Idempotencia: upsert por PK (id)
    await this.projection.upsert({
      id: evt.data.id,
      email: evt.data.email,
      name: evt.data.name,
      status: evt.data.status,
      createdAt: new Date(evt.data.createdAt),
      updatedAt: null,
      deleted: false,
    });
    this.log.debug(`projected_created user=${evt.data.id}`);
    return true;
  }

  @MessagePattern(KAFKA_TOPICS.EVT.UPDATED)
  async onUpdated(@Payload() evt: BaseEvent<UserUpdated>) {
    await this.projection.patch(evt.data.id, {
      ...(evt.data.email ? { email: evt.data.email } : {}),
      ...(evt.data.name ? { name: evt.data.name } : {}),
      ...(evt.data.status ? { status: evt.data.status } : {}),
      updatedAt: new Date(evt.data.updatedAt || new Date().toISOString()),
    });
    this.log.debug(`projected_updated user=${evt.data.id}`);
    return true;
  }

  @MessagePattern(KAFKA_TOPICS.EVT.DELETED)
  async onDeleted(@Payload() evt: BaseEvent<UserDeleted>) {
    await this.projection.patch(evt.data.id, {
      deleted: true,
      updatedAt: new Date(),
    });
    this.log.debug(`projected_deleted user=${evt.data.id}`);
    return true;
  }
}
