import config from '../../../src/config/config';
import { emailService } from '../../../src/services/email.service';

describe('email link generation', () => {
  test.each([
    ['sendResetPasswordEmail', 'reset-password'],
    ['sendVerificationEmail', 'verify-email'],
  ] as const)('%s uses the configured frontend URL and encodes its token', async (method, path) => {
    const sendMail = jest.spyOn(emailService.transport, 'sendMail').mockResolvedValue(undefined as never);
    const token = 'token+with&reserved=characters';

    await emailService[method]('person@example.test', token);

    const message = sendMail.mock.calls[0]?.[0].text;
    expect(typeof message).toBe('string');
    const link = typeof message === 'string' ? /https?:\/\/\S+/.exec(message)?.[0] : undefined;
    expect(link).toBeDefined();

    const url = new URL(link ?? '');
    expect(url.origin).toBe(new URL(config.email.frontendUrl).origin);
    expect(url.pathname).toBe(`/${path}`);
    expect(url.searchParams.get('token')).toBe(token);
  });
});
