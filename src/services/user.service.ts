import type { QueryFilter, Types } from 'mongoose';

import { User } from '../models';
import type { UserRawAttrs, UserDocument } from '../models';
import type { PaginationOptions, PaginatedResult } from '../models/plugins';
import ServiceError from '../utils/ServiceError';
import { errorTypes } from '../config/errors';

// Select only name, email, password, isEmailVerified and make all of them optional
export type UpdateUserBody = Partial<Pick<UserRawAttrs, 'name' | 'email' | 'password' | 'isEmailVerified'>>;

/**
 * Create a user
 * @param {Partial<UserRawAttrs>} userBody
 * @returns {Promise<UserDocument>}
 */
const createUser = async (userBody: UserRawAttrs): Promise<UserDocument> => {
  if (await User.isEmailTaken(userBody.email)) {
    throw new ServiceError(errorTypes.BAD_REQUEST, 'Email already taken');
  }
  return User.create(userBody);
};

/**
 * Query for users
 * @param {QueryFilter<UserDocument>} filter - Mongo filter
 * @param {QueryOptions} options - Query options
 * @param {string} [options.sortBy] - Sort option in the format: sortField:(desc|asc)
 * @param {number} [options.limit] - Maximum number of items per page (default = 10)
 * @param {number} [options.page] - Current page (default = 1)
 * @returns {Promise<PaginatedResult<UserDocument>>}
 */
const queryUsers = async (
  filter: QueryFilter<UserDocument>,
  options: PaginationOptions,
): Promise<PaginatedResult<UserDocument>> => {
  const result = await User.paginate(filter, options);
  return result;
};

/**
 * Get user by id
 * @param {string} id
 * @returns {Promise<UserDocument | null>}
 */
const getUserById = async (id: string): Promise<UserDocument | null> => {
  return User.findById(id);
};

/**
 * Get user by email
 * @param {string} email
 * @returns {Promise<UserDocument | null>}
 */
const getUserByEmail = async (email: string): Promise<UserDocument | null> => {
  return User.findOne({ email });
};

/**
 * Update user by id
 * @param {string} userId
 * @param {UpdateUserBody} updateBody
 * @returns {Promise<UserDocument>}
 */
const updateUserById = async (userId: string, updateBody: UpdateUserBody): Promise<UserDocument> => {
  const user = await getUserById(userId);
  if (!user) {
    throw new ServiceError(errorTypes.NOT_FOUND, 'User not found');
  }
  if (updateBody.email && (await User.isEmailTaken(updateBody.email, userId as unknown as Types.ObjectId))) {
    throw new ServiceError(errorTypes.BAD_REQUEST, 'Email already taken');
  }
  Object.assign(user, updateBody);
  await user.save();
  return user;
};

/**
 * Delete user by id
 * @param {string} userId
 * @returns {Promise<UserDocument>}
 */
const deleteUserById = async (userId: string): Promise<UserDocument> => {
  const user = await getUserById(userId);
  if (!user) {
    throw new ServiceError(errorTypes.NOT_FOUND, 'User not found');
  }
  await user.deleteOne();
  return user;
};

export { createUser, queryUsers, getUserById, getUserByEmail, updateUserById, deleteUserById };

// Export as service object for controller use
export const userService = {
  createUser,
  queryUsers,
  getUserById,
  getUserByEmail,
  updateUserById,
  deleteUserById,
};
