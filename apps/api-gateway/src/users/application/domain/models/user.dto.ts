export class UserApiDto {
  id!: string;
  email!: string;
  name!: string;
  status!: 'ACTIVE' | 'INACTIVE';
  createdAt!: string;
  updatedAt!: string;
}
