import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

import { UserRead } from './user/domain/user-read.entity';
import { ProjectionRepository } from './user/infrastructure/projection.repository';
import { UserReadRepository } from './user/infrastructure/user.read.repository';
import { ProjectionHandlers } from './user/application/projection.handlers';
import { QueryHandlers } from './user/application/query.handlers';
import { ClientsModule, Transport } from '@nestjs/microservices';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (cfg: ConfigService) => ({
        type: 'postgres',
        host: cfg.get('PG_READ_HOST', 'postgres_read'),
        port: parseInt(cfg.get('PG_READ_PORT', '5432'), 10),
        username: cfg.get('PG_READ_USER', 'read_user'),
        password: cfg.get('PG_READ_PASS', 'read_pass'),
        database: cfg.get('PG_READ_DB', 'users_read'),
        entities: [UserRead],

        synchronize: false,
      }),
    }),
    TypeOrmModule.forFeature([UserRead]),
    ClientsModule.registerAsync([
      {
        name: 'KAFKA_PRODUCER',
        inject: [ConfigService],
        useFactory: (cfg: ConfigService) => ({
          transport: Transport.KAFKA,
          options: {
            client: {
              clientId: 'user-query-producer',
              brokers: (cfg.get('KAFKA_BROKER_URLS') || 'kafka:9092').split(
                ',',
              ),
            },
            producer: { allowAutoTopicCreation: true },
          },
        }),
      },
    ]),
  ],
  controllers: [ProjectionHandlers, QueryHandlers],
  providers: [ProjectionRepository, UserReadRepository],
})
export class AppModule {}
