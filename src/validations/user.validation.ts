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

const getUser = {
  params: z.object({
    userId: objectId,
  }),
};

const updateUser = {
  params: z.object({
    userId: objectId,
  }),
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

const deleteUser = {
  params: z.object({
    userId: objectId,
  }),
};

export { createUser, getUsers, getUser, updateUser, deleteUser };
export type { CreateUserBody, GetUsersQuery };
