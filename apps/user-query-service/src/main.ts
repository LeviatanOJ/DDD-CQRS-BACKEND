import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Microservicio para PROYECCIÓN (consume user.event.*) Microservicio para QUERIES (request-reply)
  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.KAFKA,
    options: {
      client: {
        clientId: 'user-query',
        brokers: (process.env.KAFKA_BROKER_URLS || 'kafka:9092').split(','),
      },
      consumer: {
        groupId: 'user-query-cg',
        allowAutoTopicCreation: true,
      },
      producer: {
        allowAutoTopicCreation: true,
      },
    },
  });
  await app.startAllMicroservices();
}
bootstrap();
