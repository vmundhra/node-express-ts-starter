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

const getUsers = {
  query: z.object({
    name: z.string().exactOptional(),
    role: z.enum(['user', 'admin']).exactOptional(),
    sortBy: z.string().exactOptional(),
    limit: z.coerce.number().int().positive().exactOptional(),
    page: z.coerce.number().int().positive().exactOptional(),
  }),
};

const userId = z.object({
  userId: objectId,
});

const getUser = {
  params: userId,
};

const updateUser = {
  params: userId,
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
  params: userId,
};

export { createUser, getUsers, getUser, updateUser, deleteUser };
