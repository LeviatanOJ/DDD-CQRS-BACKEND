import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../domain/user.entity';

@Injectable()
export class UserRepository {
  constructor(
    @InjectRepository(User) private readonly repo: Repository<User>,
  ) {}

  async findByEmail(email: string) {
    return this.repo.findOne({ where: { email } });
  }

  async save(user: User) {
    return this.repo.save(user);
  }

  async updatePartial(id: string, patch: Partial<User>) {
    await this.repo.update({ id }, patch);
    return this.repo.findOne({ where: { id } });
  }

  async delete(id: string) {
    await this.repo.delete({ id });
  }
}
