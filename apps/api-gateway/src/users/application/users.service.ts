import { Injectable } from '@nestjs/common';
import { KafkaClient } from '../infrastructure/kafka/kafka.client';
import { KafkaTopics } from '../../common/config/kafka-topics';
import { requestReply } from '../../common/utils/request-reply';
import { CreateUserDto } from './dtos/create-user.dto';
import { UpdateUserDto } from './dtos/update-user.dto';
import { GetAllDto } from './dtos/get-all.dto';
import { v4 as uuid } from 'uuid';
type GetByIdQuery = { id: string; timestamp: string; queryId: string };
type GetAllQuery = GetAllDto & { timestamp: string; queryId: string };

@Injectable()
export class UsersService {
  constructor(private readonly kafka: KafkaClient) {}

  async createUser(dto: CreateUserDto) {
    const commandId = uuid();
    await this.kafka.produce(KafkaTopics.CMD_CREATE, {
      key: dto.email,
      value: { commandId, data: dto },
      headers: {
        commandId,
        'content-type': 'application/json',
      },
    });
    return { accepted: true, commandId };
  }

  async updateUser(id: string, dto: UpdateUserDto) {
    const commandId = uuid();
    const traceId = uuid();
    await this.kafka.produce(KafkaTopics.CMD_UPDATE, {
      key: id,
      value: {
        commandId,
        timestamp: new Date().toISOString(),
        actor: process.env.ACTOR ?? 'api-gateway',
        id,
        aggregateId: id,
        data: dto,
        traceId,
      },
      headers: {
        commandId,
        traceId,
        'content-type': 'application/json',
      },
    });
    return { accepted: true, commandId };
  }

  async deleteUser(id: string) {
    const commandId = uuid();
    const traceId = uuid();
    await this.kafka.produce(KafkaTopics.CMD_DELETE, {
      key: id,
      value: {
        commandId,
        timestamp: new Date().toISOString(),
        actor: process.env.ACTOR ?? 'api-gateway',
        id,
        aggregateId: id,
        traceId,
      },
      headers: {
        commandId,
        traceId,
        'content-type': 'application/json',
      },
    });
    return { accepted: true, commandId };
  }

  // Queries: request–reply → 200/404/204
  async getById(id: string) {
    const payload: GetByIdQuery = {
      id,
      timestamp: new Date().toISOString(),
      queryId: uuid(),
    };

    const raw = await requestReply<GetByIdQuery, any>(this.kafka, payload, {
      topic: KafkaTopics.QRY_GETBYID,
      key: id,
      timeoutMs: KafkaTopics.QUERY_REQUEST_TIMEOUT_MS,
    });

    if (!raw) throw new Error('empty_reply');
    if (raw.ok === false && raw.error === 'not_found')
      return { notFound: true };
    return raw.data ?? raw;
  }

  async getAll(q: GetAllDto) {
    const payload: GetAllQuery = {
      ...q,
      timestamp: new Date().toISOString(),
      queryId: uuid(),
    };

    const raw = await requestReply<GetAllQuery, any>(this.kafka, payload, {
      topic: KafkaTopics.QRY_GETALL,
      key: 'getAll',
      timeoutMs: KafkaTopics.QUERY_REQUEST_TIMEOUT_MS,
    });

    if (!raw) return [];
    if (Array.isArray(raw)) return raw;
    if (raw.ok === true && Array.isArray(raw.data)) return raw.data;
    return [];
  }
}
