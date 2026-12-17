import express from 'express';
import request from 'supertest';

import logger from '../../../src/config/logger';
import { errorHandler, successHandler } from '../../../src/config/morgan';

describe('Morgan logging', () => {
  test('formats successful requests with evaluated tokens', async () => {
    const app = express();
    app.use(successHandler);
    app.get('/ok', (_req, res) => res.sendStatus(200));
    const infoSpy = jest.spyOn(logger, 'info');

    await request(app).get('/ok').expect(200);

    expect(infoSpy).toHaveBeenCalledWith(expect.stringMatching(/^GET \/ok 200 - \d+(\.\d+)? ms$/));
  });

  test('formats error requests with evaluated tokens and the error message', async () => {
    const app = express();
    app.use(errorHandler);
    app.get('/error', (_req, res) => {
      res.locals.errorMessage = 'request failed';
      res.sendStatus(400);
    });
    const errorSpy = jest.spyOn(logger, 'error');

    await request(app).get('/error').expect(400);

    expect(errorSpy).toHaveBeenCalledWith(
      expect.stringMatching(/^GET \/error 400 - \d+(\.\d+)? ms - message: request failed$/),
    );
  });
});
