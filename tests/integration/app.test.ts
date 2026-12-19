import request from 'supertest';
import httpStatus from 'http-status';

import app from '../../src/app';

describe('CORS policy', () => {
  test('allows configured development origins', async () => {
    const response = await request(app)
      .get('/not-found')
      .set('Origin', 'http://localhost:5173')
      .expect(httpStatus.NOT_FOUND);

    expect(response.headers['access-control-allow-origin']).toBe('http://localhost:5173');
  });

  test('does not grant CORS access to an unlisted origin', async () => {
    const response = await request(app)
      .get('/not-found')
      .set('Origin', 'https://unlisted.example.test')
      .expect(httpStatus.NOT_FOUND);

    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });
});
