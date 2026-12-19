import { z } from 'zod';

import { password, objectId } from './custom.validation';

const createUser = {
  body: z.object({
    email: z.email(),
    password,
    name: z.string(),
    role: z.enum(['user', 'admin']),
  }),
};

type CreateUserBody = z.infer<typeof createUser.body>;

const getUsers = {
  query: z.object({
    name: z.string().exactOptional(),
    role: z.enum(['user', 'admin']).exactOptional(),
    sortBy: z.string().exactOptional(),
    limit: z.coerce.number().int().positive().exactOptional(),
    page: z.coerce.number().int().positive().exactOptional(),
  }),
};
type GetUsersQuery = z.infer<typeof getUsers.query>;

const userIdParams = z.object({ userId: objectId });
type UserIdParams = z.infer<typeof userIdParams>;

const getUser = { params: userIdParams };

const updateUser = {
  params: userIdParams,
  body: z
    .object({
      email: z.email().exactOptional(),
      password: password.exactOptional(),
      name: z.string().exactOptional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      error: 'At least one field must be provided',
    }),
};
type UpdateUserBody = z.infer<typeof updateUser.body>;

const deleteUser = { params: userIdParams };

export { createUser, getUsers, getUser, updateUser, deleteUser };
export type { CreateUserBody, GetUsersQuery, UserIdParams, UpdateUserBody };
