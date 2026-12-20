import type { Response } from 'express';
import httpStatus from 'http-status';

import pick from '../utils/pick';
import { userService } from '../services';
import type * as userValidation from '../validations/user.validation';
import type { ValidatedRequest } from '../types';
import ApiError from '../utils/ApiError';

// Create user handler
const createUser = async (req: ValidatedRequest<typeof userValidation.createUser>, res: Response): Promise<void> => {
  const user = await userService.createUser(req.body);
  res.status(httpStatus.CREATED).send(user);
};

// Get users handler
const getUsers = async (req: ValidatedRequest<typeof userValidation.getUsers>, res: Response): Promise<void> => {
  const filter = pick(req.query, ['name', 'role']);
  const opts = pick(req.query, ['sortBy', 'limit', 'page']);
  const result = await userService.queryUsers(filter, opts);
  res.send(result);
};

// Get user handler
const getUser = async (req: ValidatedRequest<typeof userValidation.getUser>, res: Response): Promise<void> => {
  const user = await userService.getUserById(req.params.userId);
  if (!user) {
    throw new ApiError(httpStatus.NOT_FOUND, 'User not found');
  }
  res.send(user);
};

// Update user handler
const updateUser = async (req: ValidatedRequest<typeof userValidation.updateUser>, res: Response): Promise<void> => {
  const user = await userService.updateUserById(req.params.userId, req.body);
  res.send(user);
};

// Delete user handler
const deleteUser = async (req: ValidatedRequest<typeof userValidation.deleteUser>, res: Response): Promise<void> => {
  await userService.deleteUserById(req.params.userId);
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
