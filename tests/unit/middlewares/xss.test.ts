import { Request, Response, NextFunction } from 'express';
import { xssMiddleware } from '../../../src/middlewares/xss';

describe('xssMiddleware', () => {
  let res: Partial<Response>;
  let next: NextFunction;

  beforeEach(() => {
    res = {};
    next = jest.fn();
  });

  describe('req.body sanitization', () => {
    test('sanitizes XSS payloads in flat string properties', () => {
      const req = {
        body: {
          name: '<script>alert("xss")</script>John',
          bio: '<img src=x onerror=alert(1)>Hello',
          safe: 'Normal text 123',
        },
        params: {},
        query: {},
      } as Partial<Request>;

      xssMiddleware(req as Request, res as Response, next);

      expect(req.body.name).not.toContain('<script>');
      expect(req.body.name).toContain('John');
      expect(req.body.bio).not.toContain('onerror');
      expect(req.body.safe).toBe('Normal text 123');
      expect(next).toHaveBeenCalledTimes(1);
    });

    test('recursively sanitizes nested objects and arrays', () => {
      const req = {
        body: {
          user: {
            profile: {
              title: '<script>evil()</script>Admin',
            },
          },
          tags: ['<b>ok</b>', '<script>bad()</script>tag', ['<svg onload=alert(1)>nested']],
          items: [{ label: '<a href="javascript:alert(1)">click</a>' }],
        },
        params: {},
        query: {},
      } as Partial<Request>;

      xssMiddleware(req as Request, res as Response, next);

      expect(req.body.user.profile.title).not.toContain('<script>');
      expect(req.body.tags[1]).not.toContain('<script>');
      expect(req.body.tags[2][0]).not.toContain('<svg');
      expect(req.body.tags[2][0]).toBe('&lt;svg onload=alert(1)&gt;nested');
      expect(req.body.items[0].label).not.toContain('javascript:');
      expect(next).toHaveBeenCalledTimes(1);
    });

    test('preserves non-string primitives and null values', () => {
      const req = {
        body: {
          count: 42,
          active: true,
          inactive: false,
          empty: null,
          missing: undefined,
        },
        params: {},
        query: {},
      } as Partial<Request>;

      xssMiddleware(req as Request, res as Response, next);

      expect(req.body).toEqual({
        count: 42,
        active: true,
        inactive: false,
        empty: null,
        missing: undefined,
      });
      expect(next).toHaveBeenCalledTimes(1);
    });

    test('handles a plain string req.body', () => {
      const req = {
        body: '<script>alert(1)</script>raw',
        params: {},
        query: {},
      } as Partial<Request>;

      xssMiddleware(req as Request, res as Response, next);

      expect(req.body).not.toContain('<script>');
      expect(req.body).toContain('raw');
      expect(next).toHaveBeenCalledTimes(1);
    });
  });

  describe('req.params sanitization', () => {
    test('sanitizes route parameters in place', () => {
      const req = {
        params: {
          id: '123<script>alert(1)</script>',
          slug: 'valid-slug',
        },
        query: {},
      } as Partial<Request>;

      xssMiddleware(req as Request, res as Response, next);

      expect(req.params?.id).not.toContain('<script>');
      expect(req.params?.id).toContain('123');
      expect(req.params?.slug).toBe('valid-slug');
      expect(next).toHaveBeenCalledTimes(1);
    });
  });

  describe('req.query sanitization (Express 5 getter-only)', () => {
    test('sanitizes req.query even when defined as a read-only getter', () => {
      const req = { query: {}, params: {} } as Partial<Request>;

      // Simulate Express 5 IncomingMessage read-only getter for req.query
      Object.defineProperty(req, 'query', {
        get() {
          return {
            search: '<script>alert("q")</script>query',
            filters: ['<img src=x onerror=alert(1)>a', 'clean'],
          };
        },
        configurable: true,
        enumerable: true,
      });

      expect(() => {
        xssMiddleware(req as Request, res as Response, next);
      }).not.toThrow();

      expect(req.query?.search).not.toContain('<script>');
      expect(req.query?.search).toContain('query');
      expect((req.query?.filters as string[])[0]).not.toContain('onerror');
      expect((req.query?.filters as string[])[1]).toBe('clean');
      expect(next).toHaveBeenCalledTimes(1);
    });
  });

  describe('missing request properties', () => {
    test('skips sanitization cleanly when body, params, and query are undefined', () => {
      const req = { query: {}, params: {} } as Partial<Request>;

      xssMiddleware(req as Request, res as Response, next);

      expect(req.body).toBeUndefined();
      expect(req.params).toStrictEqual({});
      expect(req.query).toStrictEqual({});
      expect(next).toHaveBeenCalledTimes(1);
    });
  });
});
