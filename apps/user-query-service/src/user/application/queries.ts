export type GetAllUsersQuery = {
  queryId: string;
  timestamp: string;
  page?: number;
  pageSize?: number;
  text?: string; // busca por email-name
  status?: string; // filtra por status
  includeDeleted?: boolean;
};

export type GetByIdQuery = {
  queryId: string;
  timestamp: string;
  id: string;
  includeDeleted?: boolean;
};

// DTO de salida
export type UserDTO = {
  id: string;
  email: string;
  name: string;
  status: string;
  createdAt: string | null;
  updatedAt: string | null;
  deleted: boolean;
};

export type PaginatedResponse<T> = {
  ok: boolean;
  data: T[];
  total: number;
  page: number;
  pageSize: number;
};

export type SingleResponse<T> = {
  ok: boolean;
  data?: T;
  error?: string;
};
