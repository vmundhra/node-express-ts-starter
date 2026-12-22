import { User, type UserDocument } from '../models';
import ServiceError from '../utils/ServiceError';
import { errorTypes } from '../config/errors';
import {
  userDtoSchema,
  type CreateUserInput,
  type PaginatedResult,
  type PaginationOptions,
  type UpdateUserInput,
  type UserDto,
  type UserFilter,
} from '../schemas';

const toUserDto = (user: UserDocument): UserDto =>
  userDtoSchema.parse({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    isEmailVerified: user.isEmailVerified,
  });

const createUser = async (userBody: CreateUserInput): Promise<UserDto> => {
  if (await User.isEmailTaken(userBody.email)) {
    throw new ServiceError(errorTypes.BAD_REQUEST, 'Email already taken');
  }
  const user = await User.create(userBody);
  return toUserDto(user);
};

/**
 * Query for users
 * @param {UserFilter} filter - User filter fields
 * @param {PaginationOptions} options - Pagination options
 * @param {string} [options.sortBy] - Sort option in the format: sortField:(desc|asc)
 * @param {number} [options.limit] - Maximum number of items per page (default = 10)
 * @param {number} [options.page] - Current page (default = 1)
 * @returns {Promise<PaginatedResult<UserDto>>}
 */
const queryUsers = async (filter: UserFilter, options: PaginationOptions): Promise<PaginatedResult<UserDto>> => {
  const result = await User.paginate(filter, options);
  return {
    ...result,
    items: result.items.map(toUserDto),
  };
};

const getUserById = async (id: string): Promise<UserDto | null> => {
  const user = await User.findById(id);
  return user ? toUserDto(user) : null;
};

const getUserByEmail = async (email: string): Promise<UserDto | null> => {
  const user = await User.findOne({ email });
  return user ? toUserDto(user) : null;
};

const verifyUserCredentials = async (email: string, password: string): Promise<UserDto | null> => {
  const user = await User.findOne({ email });
  if (!user || !(await user.isPasswordMatch(password))) {
    return null;
  }
  return toUserDto(user);
};

const updateUserById = async (userId: string, updateBody: UpdateUserInput): Promise<UserDto> => {
  const user = await User.findById(userId);
  if (!user) {
    throw new ServiceError(errorTypes.NOT_FOUND, 'User not found');
  }
  if (updateBody.email && (await User.isEmailTaken(updateBody.email, userId))) {
    throw new ServiceError(errorTypes.BAD_REQUEST, 'Email already taken');
  }
  Object.assign(user, updateBody);
  await user.save();
  return toUserDto(user);
};

const deleteUserById = async (userId: string): Promise<UserDto> => {
  const user = await User.findById(userId);
  if (!user) {
    throw new ServiceError(errorTypes.NOT_FOUND, 'User not found');
  }
  await user.deleteOne();
  return toUserDto(user);
};

export { createUser, queryUsers, getUserById, getUserByEmail, verifyUserCredentials, updateUserById, deleteUserById };

// Export as service object for controller use
export const userService = {
  createUser,
  queryUsers,
  getUserById,
  getUserByEmail,
  verifyUserCredentials,
  updateUserById,
  deleteUserById,
};
