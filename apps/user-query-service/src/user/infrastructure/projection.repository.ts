import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserRead } from '../domain/user-read.entity';

type UpsertInput = {
  id: string;
  email: string;
  name: string;
  status: string;
  createdAt: Date | null;
  updatedAt: Date | null;
  deleted: boolean;
};

@Injectable()
export class ProjectionRepository {
  constructor(
    @InjectRepository(UserRead) private readonly repo: Repository<UserRead>,
  ) {}

  // Idempotente: si existe -> actualiza, si no -> inserta
  async upsert(input: UpsertInput) {
    await this.repo.upsert(input, ['id']);
  }

  // Patch parcial para updated/deleted
  async patch(id: string, fields: Partial<UserRead>) {
    await this.repo.update({ id }, fields);
  }
}
