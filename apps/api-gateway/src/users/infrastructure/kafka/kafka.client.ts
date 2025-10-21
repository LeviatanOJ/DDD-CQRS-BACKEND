import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Kafka, Partitioners, logLevel } from 'kafkajs';
import { KafkaTopics } from '../../../common/config/kafka-topics';

type ProduceInput = {
  key?: string;
  value: any;
  headers?: Record<string, string>;
};

type WaitForReplyArgs = {
  correlationId: string;
  replyTopic: string;
  partition?: number;
  timeoutMs: number;
};

@Injectable()
export class KafkaClient implements OnModuleInit, OnModuleDestroy {
  private kafka: Kafka;
  private producer: ReturnType<Kafka['producer']>;
  private consumer: ReturnType<Kafka['consumer']>;
  private pending = new Map<string, (data: any) => void>();
  private replyTopic = KafkaTopics.REPLY_TOPIC;
  private replyPartition = KafkaTopics.REPLY_PARTITION;

  constructor() {
    const brokers = (process.env.KAFKA_BROKER_URLS ?? 'localhost:9092')
      .split(',')
      .map((s) => s.trim());

    this.kafka = new Kafka({
      clientId: 'api-gateway',
      brokers,
      logLevel: logLevel.NOTHING,
    });

    this.producer = this.kafka.producer({
      createPartitioner: Partitioners.DefaultPartitioner,
      allowAutoTopicCreation: false,
    });

    // consumer group específico para las replies del gateway
    this.consumer = this.kafka.consumer({ groupId: 'gateway-query-cg' });
  }

  async onModuleInit() {
    await this.producer.connect();
    await this.consumer.connect();
    await this.consumer.subscribe({
      topic: this.replyTopic,
      fromBeginning: false,
    });

    // escucha replies y resuelve promesas por correlationId
    await this.consumer.run({
      eachMessage: async ({ message }) => {
        const headers = message.headers || {};
        const corr = (
          headers['correlationId'] as Buffer | string | undefined
        )?.toString?.() as string | undefined;

        if (!corr) return;

        const resolver = this.pending.get(corr);
        if (!resolver) return;

        try {
          const valStr = message.value?.toString() ?? '{}';
          const data = JSON.parse(valStr);
          resolver(data);
        } catch {
          resolver({ error: 'Invalid JSON in reply' });
        } finally {
          this.pending.delete(corr);
        }
      },
    });

    console.log(
      `[kafka] producer+consumer ready; replies on ${this.replyTopic}:${this.replyPartition}`,
    );
  }

  async onModuleDestroy() {
    await Promise.allSettled([
      this.consumer.disconnect(),
      this.producer.disconnect(),
    ]);
  }

  async produce(topic: string, { key, value, headers }: ProduceInput) {
    const payload = {
      topic,
      messages: [
        {
          key,
          value: Buffer.from(JSON.stringify(value)),
          headers,
        },
      ],
    };
    await this.producer.send(payload);
  }

  waitForReply<T>({
    correlationId,
    replyTopic,
    timeoutMs,
  }: WaitForReplyArgs): Promise<T> {
    if (replyTopic !== this.replyTopic) {
    }

    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(correlationId);
        reject(new Error(`Kafka reply timeout after ${timeoutMs}ms`));
      }, timeoutMs);

      this.pending.set(correlationId, (data: any) => {
        clearTimeout(timer);
        resolve(data as T);
      });
    });
  }
}
