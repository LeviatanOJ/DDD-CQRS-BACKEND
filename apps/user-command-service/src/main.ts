import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Arranca mi microservicio Kafka
  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.KAFKA,
    options: {
      client: {
        clientId: 'user-command-service',
        brokers: (process.env.KAFKA_BROKER_URLS || 'kafka:9092').split(','),
      },
      consumer: {
        groupId: 'user-command-cg',
        allowAutoTopicCreation: true,
      },
    },
  });

  await app.startAllMicroservices();
}
bootstrap();
