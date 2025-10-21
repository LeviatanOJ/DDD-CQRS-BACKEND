import { Module } from '@nestjs/common';
import { UsersController } from './interfaces/http/users.controller';
import { HealthController } from './interfaces/http/health.controller';
import { UsersService } from './users/application/users.service';
import { KafkaModule } from './users/infrastructure/kafka/kafka.module';

@Module({
  imports: [KafkaModule],
  controllers: [UsersController, HealthController],
  providers: [UsersService],
})
export class AppModule {}
