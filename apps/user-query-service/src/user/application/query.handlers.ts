import { Controller, Logger, Inject } from '@nestjs/common';
import {
  MessagePattern,
  Payload,
  Ctx,
  KafkaContext,
} from '@nestjs/microservices';
import { ClientKafka } from '@nestjs/microservices';
import { KAFKA_TOPICS } from '../../common/kafka-topics';
import type {
  GetAllUsersQuery,
  GetByIdQuery,
  PaginatedResponse,
  SingleResponse,
  UserDTO,
} from './queries';
import { UserReadRepository } from '../infrastructure/user.read.repository';

@Controller()
export class QueryHandlers {
  private readonly log = new Logger(QueryHandlers.name);

  constructor(
    private readonly repo: UserReadRepository,
    @Inject('KAFKA_PRODUCER') private readonly producer: ClientKafka,
  ) {}

  // helper para emitir reply leyendo headers camelCase o kebab-case
  private async reply(ctx: KafkaContext, payload: any) {
    const headers = (ctx.getMessage().headers || {}) as Record<string, any>;
    const replyTopic =
      headers['replyTopic']?.toString() || headers['reply-topic']?.toString();
    const replyPartition =
      headers['replyPartition']?.toString() ||
      headers['reply-partition']?.toString();
    const correlationId =
      headers['correlationId']?.toString() ||
      headers['correlation-id']?.toString();

    if (!replyTopic) {
      this.log.warn('No replyTopic header; skipping manual reply');
      return;
    }

    // reenviamos correlationId para que el caller haga matching
    await this.producer.emit(replyTopic, {
      value: JSON.stringify(payload),
      headers: {
        correlationId,
        'correlation-id': correlationId,
      },
      // si tienes 1 partición, 0 está bien; si viene header lo usamos
      ...(replyPartition ? { partition: Number(replyPartition) } : {}),
    });
  }

  @MessagePattern(KAFKA_TOPICS.QRY.GET_BY_ID)
  async getById(
    @Payload() q: GetByIdQuery,
    @Ctx() ctx: KafkaContext,
  ): Promise<void> {
    // 👈 devolvemos void; respondemos manual
    this.log.debug(`getById received id=${q.id}`);

    const row = await this.repo.findById(q.id, !!q.includeDeleted);
    if (!row) {
      await this.reply(ctx, { ok: false, error: 'not_found' }); // 👈
      this.log.debug(`getById not_found id=${q.id}`);
      return;
    }

    const data: UserDTO = {
      id: row.id,
      email: row.email,
      name: row.name,
      status: row.status,
      createdAt: row.createdAt ? row.createdAt.toISOString() : null,
      updatedAt: row.updatedAt ? row.updatedAt.toISOString() : null,
      deleted: row.deleted,
    };

    await this.reply(ctx, { ok: true, data }); // 👈
  }

  @MessagePattern(KAFKA_TOPICS.QRY.GET_ALL)
  async getAll(@Payload() q: any, @Ctx() ctx: KafkaContext): Promise<void> {
    const page = Math.max(1, q.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, q.pageSize ?? 10));
    const [rows, total] = await this.repo.findPaged({
      page,
      pageSize,
      text: q.text,
      status: q.status,
      includeDeleted: !!q.includeDeleted,
    });
    const data = rows.map((r) => ({
      id: r.id,
      email: r.email,
      name: r.name,
      status: r.status,
      createdAt: r.createdAt ? r.createdAt.toISOString() : null,
      updatedAt: r.updatedAt ? r.updatedAt.toISOString() : null,
      deleted: r.deleted,
    }));
    await this.reply(ctx, { ok: true, data, total, page, pageSize });
  }
}
