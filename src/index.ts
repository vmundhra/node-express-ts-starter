import mongoose from 'mongoose';
import http from 'http';

import app from './app';
import config from './config/config';
import logger from './config/logger';
import closeServerAndDatabase from './utils/shutdown';

let server: http.Server | undefined;
let shuttingDown = false;

mongoose
  .connect(config.mongoose.url, config.mongoose.options)
  .then(() => {
    logger.info('Connected to MongoDB');
    server = app.listen(config.port, () => {
      logger.info(`Listening to port ${String(config.port)}`);
    });
  })
  .catch((error: unknown) => {
    logger.error('Failed to connect to MongoDB:', error);
    void shutdown(1);
  });

const shutdown = async (exitCode: number): Promise<void> => {
  if (shuttingDown) {
    return;
  }
  shuttingDown = true;

  try {
    await closeServerAndDatabase(server, () => mongoose.disconnect());
    server = undefined;
    logger.info('Server and database connections closed');
  } catch (error) {
    logger.error('Error during shutdown:', error);
    process.exitCode = 1;
    return;
  }

  process.exitCode = exitCode;
};

const unexpectedErrorHandler = (error: Error): void => {
  logger.error(error);
  void shutdown(1);
};

const unhandledRejectionHandler = (reason: unknown): void => {
  logger.error('Unhandled promise rejection:', reason);
  void shutdown(1);
};

process.on('uncaughtException', unexpectedErrorHandler);
process.on('unhandledRejection', unhandledRejectionHandler);

process.on('SIGTERM', () => {
  logger.info('SIGTERM received');
  void shutdown(0);
});
