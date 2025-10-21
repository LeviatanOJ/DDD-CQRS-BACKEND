import { v4 as uuid } from 'uuid';
import { KafkaTopics } from '../config/kafka-topics';
import type { KafkaClient } from '../../users/infrastructure/kafka/kafka.client';

type SendOptions = {
  topic: string;
  key?: string;
  timeoutMs?: number;
};

export async function requestReply<TReq, TRes>(
  kafka: KafkaClient,
  payload: TReq,
  { topic, key, timeoutMs }: SendOptions,
): Promise<TRes> {
  const correlationId = uuid();
  const replyTopic = KafkaTopics.REPLY_TOPIC;
  const replyPartition = KafkaTopics.REPLY_PARTITION;

  await kafka.produce(topic, {
    key,
    value: {
      ...payload,
      timestamp: new Date().toISOString(),
      correlationId,
    },
    headers: {
      correlationId,
      replyTopic,
      replyPartition: String(replyPartition),
      'content-type': 'application/json',
    },
  });

  const ms = timeoutMs ?? KafkaTopics.QUERY_REQUEST_TIMEOUT_MS;
  const result = await kafka.waitForReply<TRes>({
    correlationId,
    replyTopic,
    timeoutMs: ms,
    partition: replyPartition,
  });

  return result;
}
