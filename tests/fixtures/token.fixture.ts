/*

import { addMinutes } from 'date-fns';

import config from '../../src/config/config';
import { tokenTypes } from '../../src/config/tokens';
import { tokenService } from '../../src/services/token.service';
import { userOne, admin } from './user.fixture';

const accessTokenExpires = addMinutes(new Date(), config.jwt.accessExpirationMinutes);
const userOneAccessToken = tokenService.generateToken(userOne._id.toHexString(), accessTokenExpires, tokenTypes.ACCESS);
const adminAccessToken = tokenService.generateToken(admin._id.toHexString(), accessTokenExpires, tokenTypes.ACCESS);

export { userOneAccessToken, adminAccessToken };
*/

import { addMinutes } from 'date-fns';

import config from '../../src/config/config';
import { tokenTypes } from '../../src/config/tokens';
import { tokenService } from '../../src/services/token.service';
import { userOne, admin } from './user.fixture';

// 1. Declare the variables at the top level without assigning them yet
let userOneAccessToken: string;
let adminAccessToken: string;

// 2. Use beforeAll to handle the asynchronous token generation
beforeAll(async () => {
  const accessTokenExpires = addMinutes(new Date(), config.jwt.accessExpirationMinutes);

  userOneAccessToken = await tokenService.generateToken(userOne._id.toHexString(), accessTokenExpires, tokenTypes.ACCESS);
  adminAccessToken = await tokenService.generateToken(admin._id.toHexString(), accessTokenExpires, tokenTypes.ACCESS);
});

// 3. Export a getter function so other test files receive the resolved values
export const getUserOneAccessToken = (): string => userOneAccessToken;
export const getAdminAccessToken = (): string => adminAccessToken;
