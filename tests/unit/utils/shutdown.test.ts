import { createServer } from 'node:http';

import closeServerAndDatabase from '../../../src/utils/shutdown';

describe('closeServerAndDatabase', () => {
  test('closes the HTTP server and disconnects the database', async () => {
    const server = createServer();
    await new Promise<void>((resolve) => server.listen(0, resolve));
    const disconnectDatabase = jest.fn().mockResolvedValue(undefined);

    await closeServerAndDatabase(server, disconnectDatabase);

    expect(server.listening).toBe(false);
    expect(disconnectDatabase).toHaveBeenCalledTimes(1);
  });

  test('disconnects the database when no HTTP server was started', async () => {
    const disconnectDatabase = jest.fn().mockResolvedValue(undefined);

    await closeServerAndDatabase(undefined, disconnectDatabase);

    expect(disconnectDatabase).toHaveBeenCalledTimes(1);
  });

  test('disconnects the database even when closing the HTTP server fails', async () => {
    const server = createServer();
    const disconnectDatabase = jest.fn().mockResolvedValue(undefined);

    await expect(closeServerAndDatabase(server, disconnectDatabase)).rejects.toThrow();

    expect(disconnectDatabase).toHaveBeenCalledTimes(1);
  });
});
