import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ClientsModule, Transport } from '@nestjs/microservices';

import { User } from './user/domain/user.entity';
import { UserRepository } from './user/infrastructure/user.repository';
import { EventPublisher } from './user/infrastructure/event.publisher';
import { UserCommandController } from './user/application/command.handlers';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (cfg: ConfigService) => ({
        type: 'postgres',
        host: cfg.get('PG_WRITE_HOST', 'postgres_write'),
        port: parseInt(cfg.get('PG_WRITE_PORT', '5432'), 10),
        username: cfg.get('PG_WRITE_USER', 'write_user'),
        password: cfg.get('PG_WRITE_PASS', 'write_pass'),
        database: cfg.get('PG_WRITE_DB', 'users_write'),
        entities: [User],
        synchronize: false,
      }),
    }),
    TypeOrmModule.forFeature([User]),
    ClientsModule.registerAsync([
      {
        name: 'KAFKA_PRODUCER',
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (cfg: ConfigService) => ({
          transport: Transport.KAFKA,
          options: {
            client: {
              clientId: 'user-command-producer',
              brokers: cfg.get('KAFKA_BROKER_URLS', 'kafka:9092')!.split(','),
            },
            producer: { allowAutoTopicCreation: true },
          },
        }),
      },
    ]),
  ],
  controllers: [UserCommandController],
  providers: [UserRepository, EventPublisher],
})
export class AppModule {}
