import type { Server } from 'node:http';

const closeServerAndDatabase = async (
  server: Server | undefined,
  disconnectDatabase: () => Promise<unknown>,
): Promise<void> => {
  try {
    if (server) {
      await new Promise<void>((resolve, reject) => {
        server.close((error) => {
          if (error) {
            reject(error);
            return;
          }
          resolve();
        });
      });
    }
  } finally {
    await disconnectDatabase();
  }
};

export default closeServerAndDatabase;
