import { UserApiDto } from '../../application/domain/models/user.dto';

export const mapUserToApi = (raw: any): UserApiDto => ({
  id: raw.id,
  email: raw.email,
  name: raw.name,
  status: raw.status ?? 'ACTIVE',
  createdAt: raw.createdAt ?? raw.created_at ?? raw.created_at_iso ?? '',
  updatedAt: raw.updatedAt ?? raw.updated_at ?? raw.updated_at_iso ?? '',
});
