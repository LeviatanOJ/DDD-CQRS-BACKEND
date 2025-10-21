export type CreateUserCommand = {
  commandId: string;
  timestamp: string;
  actor?: string;
  data: { email: string; name: string; password: string };
  traceId?: string;
};

export type UpdateUserCommand = {
  commandId: string;
  timestamp: string;
  actor?: string;
  id: string;
  data: Partial<{
    email: string;
    name: string;
    status: string;
    password: string;
  }>;
  traceId?: string;
};

export type DeleteUserCommand = {
  commandId: string;
  timestamp: string;
  actor?: string;
  id: string;
  traceId?: string;
};
