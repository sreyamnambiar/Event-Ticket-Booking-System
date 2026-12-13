import { afterEach, describe, expect, it, vi } from 'vitest';
import { api } from './client';

describe('API URL configuration', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it('uses the configured API origin for production requests', async () => {
    vi.stubEnv('VITE_API_URL', 'https://api.example.com/');
    const fetchMock = vi.fn().mockResolvedValue({
      status: 200,
      ok: true,
      json: async () => ({ token: 'token', user: { id: 1, name: 'User', email: 'user@example.com', role: 'user' } }),
    });
    vi.stubGlobal('fetch', fetchMock);

    await api.login({ email: 'user@example.com', password: 'password123' });

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.example.com/api/auth/login',
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('keeps same-origin API requests when no API origin is configured', async () => {
    vi.stubEnv('VITE_API_URL', '');
    const fetchMock = vi.fn().mockResolvedValue({
      status: 200,
      ok: true,
      json: async () => ({ token: 'token', user: { id: 1, name: 'User', email: 'user@example.com', role: 'user' } }),
    });
    vi.stubGlobal('fetch', fetchMock);

    await api.login({ email: 'user@example.com', password: 'password123' });

    expect(fetchMock).toHaveBeenCalledWith('/api/auth/login', expect.objectContaining({ method: 'POST' }));
  });
});
