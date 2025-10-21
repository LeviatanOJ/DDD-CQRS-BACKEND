import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

@Entity({ name: 'users_read' })
export class UserRead {
  @PrimaryColumn('uuid')
  id!: string;

  @Index()
  @Column({ type: 'text' })
  email!: string;

  @Column({ type: 'text' })
  name!: string;

  @Column({ type: 'text' })
  status!: string;

  @Column({ name: 'created_at', type: 'timestamptz', nullable: true })
  createdAt!: Date | null;

  @Column({ name: 'updated_at', type: 'timestamptz', nullable: true })
  updatedAt!: Date | null;

  @Column({ type: 'boolean', default: false })
  deleted!: boolean;
}
