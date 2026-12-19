import { jwtVerify } from 'jose';

import { tokenService } from '../../../src/services/token.service';
import { tokenTypes } from '../../../src/config/tokens';

jest.mock('jose', () => {
  const actual = jest.requireActual<typeof import('jose')>('jose');
  return { ...actual, jwtVerify: jest.fn() };
});

describe('tokenService.verifyToken', () => {
  beforeEach(() => {
    jest.mocked(jwtVerify).mockReset();
  });

  test('rethrows unexpected verification errors instead of treating them as invalid credentials', async () => {
    const error = new Error('unexpected verifier failure');
    jest.mocked(jwtVerify).mockRejectedValueOnce(error);

    await expect(tokenService.verifyToken('malformed-token', tokenTypes.REFRESH)).rejects.toBe(error);
  });
});
