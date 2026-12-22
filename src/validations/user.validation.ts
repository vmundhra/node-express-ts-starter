import {
  createUserInputSchema,
  paginationQuerySchema,
  roleSchema,
  updateUserInputSchema,
  userFilterSchema,
  userIdParamSchema,
} from '../schemas';

const createUser = {
  body: createUserInputSchema.extend({
    role: roleSchema,
  }),
};

const getUsers = {
  query: userFilterSchema.extend(paginationQuerySchema.omit({ populate: true }).shape),
};

const getUser = {
  params: userIdParamSchema,
};

const updateUser = {
  params: userIdParamSchema,
  body: updateUserInputSchema.omit({ isEmailVerified: true }).refine((data) => Object.keys(data).length > 0, {
    error: 'At least one field must be provided',
  }),
};

const deleteUser = {
  params: userIdParamSchema,
};

export { createUser, getUsers, getUser, updateUser, deleteUser };
