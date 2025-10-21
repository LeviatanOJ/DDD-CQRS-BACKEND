import { Controller, Logger } from '@nestjs/common';
import {
  MessagePattern,
  Payload,
  Ctx,
  KafkaContext,
} from '@nestjs/microservices';
import type {
  CreateUserCommand,
  UpdateUserCommand,
  DeleteUserCommand,
} from './commands';
import { UserRepository } from '../infrastructure/user.repository';
import { EventPublisher } from '../infrastructure/event.publisher';
import { User } from '../domain/user.entity';
import { Email } from '../domain/email.vo';
import { PasswordHash } from '../domain/password-hash.vo';

const TOPIC_EVT = {
  CREATED: process.env.TOPIC_EVT_CREATED || 'user.event.created',
  UPDATED: process.env.TOPIC_EVT_UPDATED || 'user.event.updated',
  DELETED: process.env.TOPIC_EVT_DELETED || 'user.event.deleted',
};

@Controller()
export class UserCommandController {
  private readonly log = new Logger(UserCommandController.name);
  constructor(
    private readonly repo: UserRepository,
    private readonly events: EventPublisher,
  ) {}

  @MessagePattern(process.env.TOPIC_CMD_CREATE || 'user.command.create')
  async handleCreate(
    @Payload() message: CreateUserCommand,
    @Ctx() _ctx: KafkaContext,
  ) {
    const { commandId, data, traceId } = message;
    const email = Email.create(data.email);
    const existing = await this.repo.findByEmail(email.value);
    if (existing) {
      this.log.warn(`Email duplicado ${email.value} cmd=${commandId}`);
      throw new Error('El email ya está registrado');
    }
    const pwd = await PasswordHash.fromPlain(data.password);

    const user = new User();
    user.email = email.value;
    user.name = data.name;
    user.passwordHash = pwd.value;
    user.status = 'ACTIVE';

    const saved = await this.repo.save(user);

    await this.events.publish(TOPIC_EVT.CREATED, {
      eventId: cryptoRandom(),
      timestamp: new Date().toISOString(),
      aggregateId: saved.id,
      data: {
        id: saved.id,
        email: saved.email,
        name: saved.name,
        status: saved.status,
        createdAt: saved.createdAt,
      },
      traceId,
    });

    return true;
  }

  @MessagePattern(process.env.TOPIC_CMD_UPDATE || 'user.command.update')
  async handleUpdate(@Payload() message: UpdateUserCommand) {
    const { id, data, traceId } = message;
    const patch: Partial<User> = {};
    if (data.email) patch.email = Email.create(data.email).value;
    if (data.name) patch.name = data.name;
    if (data.status) patch.status = data.status;
    if (data.password)
      patch.passwordHash = (await PasswordHash.fromPlain(data.password)).value;
    const updated = await this.repo.updatePartial(id, patch);
    await this.events.publish(TOPIC_EVT.UPDATED, {
      eventId: cryptoRandom(),
      timestamp: new Date().toISOString(),
      aggregateId: id,
      data: {
        id,
        email: updated?.email,
        name: updated?.name,
        status: updated?.status,
        updatedAt: updated?.updatedAt,
      },
      traceId,
    });
    return true;
  }

  @MessagePattern(process.env.TOPIC_CMD_DELETE || 'user.command.delete')
  async handleDelete(@Payload() message: DeleteUserCommand) {
    const { id, traceId } = message;
    await this.repo.delete(id);
    await this.events.publish(TOPIC_EVT.DELETED, {
      eventId: cryptoRandom(),
      timestamp: new Date().toISOString(),
      aggregateId: id,
      data: { id },
      traceId,
    });
    return true;
  }
}

function cryptoRandom() {
  return (
    Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)
  );
}
