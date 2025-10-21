import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, Repository } from 'typeorm';
import { UserRead } from '../domain/user-read.entity';

type FindPagedInput = {
  page: number;
  pageSize: number;
  text?: string;
  status?: string;
  includeDeleted: boolean;
};

@Injectable()
export class UserReadRepository {
  constructor(
    @InjectRepository(UserRead) private readonly repo: Repository<UserRead>,
  ) {}

  async findById(id: string, includeDeleted = false) {
    return this.repo.findOne({
      where: includeDeleted ? { id } : { id, deleted: false },
    });
  }

  async findPaged(input: FindPagedInput): Promise<[UserRead[], number]> {
    const { page, pageSize, text, status, includeDeleted } = input;

    const where: any = {};
    if (!includeDeleted) where.deleted = false;
    if (status) where.status = status;
    if (text && text.trim()) {
      // Busco por email o name. Con QueryBuilder para OR + ILIKE
      const qb = this.repo.createQueryBuilder('u');
      qb.where(where);
      qb.andWhere('(u.email ILIKE :t OR u.name ILIKE :t)', {
        t: `%${text.trim()}%`,
      });
      qb.skip((page - 1) * pageSize)
        .take(pageSize)
        .orderBy('u.created_at', 'DESC');
      const [rows, count] = await qb.getManyAndCount();
      return [rows, count];
    }

    // Caso sin "text": uso findAndCount directo
    return this.repo.findAndCount({
      where,
      order: { createdAt: 'DESC' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
  }
}
