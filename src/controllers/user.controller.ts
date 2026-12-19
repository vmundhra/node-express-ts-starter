import type { Request, Response } from 'express';
import httpStatus from 'http-status';

import pick from '../utils/pick';
import { userService } from '../services';
import type { CreateUserBody, GetUsersQuery, UpdateUserBody, UserIdParams } from '../validations';
import ApiError from '../utils/ApiError';

// Create user handler
const createUser = async (req: Request<Record<string, string>, unknown, CreateUserBody>, res: Response): Promise<void> => {
  const user = await userService.createUser(req.body);
  res.status(httpStatus.CREATED).send(user);
};

// Get users handler
const getUsers = async (
  req: Request<Record<string, string>, unknown, unknown, GetUsersQuery>,
  res: Response,
): Promise<void> => {
  const query = req.query;
  const filter = pick(query, ['name', 'role']);
  const opts = pick(query, ['sortBy', 'limit', 'page']);
  const result = await userService.queryUsers(filter, opts);
  res.send(result);
};

// Get user handler
const getUser = async (req: Request<UserIdParams>, res: Response): Promise<void> => {
  const { userId } = req.params;
  const user = await userService.getUserById(userId);
  if (!user) {
    throw new ApiError(httpStatus.NOT_FOUND, 'User not found');
  }
  res.send(user);
};

// Update user handler
const updateUser = async (req: Request<UserIdParams, unknown, UpdateUserBody>, res: Response): Promise<void> => {
  const { userId } = req.params;
  const user = await userService.updateUserById(userId, req.body);
  res.send(user);
};

// Delete user handler
const deleteUser = async (req: Request<UserIdParams>, res: Response): Promise<void> => {
  const { userId } = req.params;
  await userService.deleteUserById(userId);
  res.status(httpStatus.NO_CONTENT).send();
};

// Export as controller object for route imports
export const userController = {
  createUser,
  getUsers,
  getUser,
  updateUser,
  deleteUser,
};
