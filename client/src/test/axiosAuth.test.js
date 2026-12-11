import { beforeEach, describe, expect, it } from 'vitest';
import api from '../api/axios';

describe('axios Bearer token fallback', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('stores org/admin tokens on login responses and attaches matching Authorization headers', async () => {
    const reqHandler = api.interceptors.request.handlers[0].fulfilled;
    const resHandler = api.interceptors.response.handlers[0].fulfilled;

    resHandler({
      config: { url: '/auth/login' },
      data: { token: 'org-jwt-123' },
    });
    resHandler({
      config: { url: '/admin/login' },
      data: { token: 'admin-jwt-456' },
    });

    const orgConfig = reqHandler({ url: '/dashboard', headers: {} });
    expect(orgConfig.headers.Authorization).toBe('Bearer org-jwt-123');

    const adminConfig = reqHandler({ url: '/admin/overview', headers: {} });
    expect(adminConfig.headers.Authorization).toBe('Bearer admin-jwt-456');

    resHandler({ config: { url: '/auth/logout' }, data: {} });
    const afterLogoutConfig = reqHandler({ url: '/dashboard', headers: {} });
    expect(afterLogoutConfig.headers.Authorization).toBeUndefined();
  });
});
