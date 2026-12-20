import { afterEach, describe, expect, it, vi } from 'vitest';
import { Api } from './api';

const reply = (data: unknown, status = 200) => Response.json(data, { status });
const session = { role: 'STUDENT', accessToken: 'example', id: 'test', displayName: 'Prueba' };
afterEach(() => vi.unstubAllGlobals());

describe('Sesión y consultas', () => {
  it('comparte la renovación de tres consultas vencidas y sólo reintenta una vez', async () => {
    const api = new Api();
    const calls = vi.fn(async (url: string, options: RequestInit) => {
      if (url.endsWith('/csrf')) return reply({ token: 'csrf' });
      if (url.endsWith('/refresh')) return reply(session);
      const headers = options.headers as Record<string, string>;
      return headers['Authorization'] === 'Bearer example' ? reply({ ok: true }) : reply({}, 401);
    });
    vi.stubGlobal('fetch', calls);
    const results = await Promise.all(
      ['agenda', 'notifications', 'me'].map((path) => api.call(path)),
    );
    expect(results).toEqual([{ ok: true }, { ok: true }, { ok: true }]);
    expect(calls.mock.calls.filter(([url]) => url.endsWith('/refresh'))).toHaveLength(1);
    expect(calls).toHaveBeenCalledTimes(8);
  });
  it('cierra la sesión y borra el token de acceso', async () => {
    const api = new Api();
    const calls = vi
      .fn()
      .mockResolvedValueOnce(reply({ token: 'csrf' }))
      .mockResolvedValueOnce(reply(session))
      .mockResolvedValueOnce(reply({ token: 'csrf' }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', calls);
    await api.login('cuenta@example.invalid', 'ejemplo');
    expect(api.session()?.id).toEqual('test');
    await api.logout();
    expect(api.session()).toBeNull();
  });
  it('recupera páginas sucesivas', async () => {
    const api = new Api();
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(reply({ total: 2, items: [1] }))
        .mockResolvedValueOnce(reply({ total: 2, items: [2] })),
    );
    expect(await api.all('agenda?status=BOOKED')).toEqual([1, 2]);
  });
  it('propaga el motivo del conflicto sin reintentar', async () => {
    const api = new Api();
    const fetcher = vi.fn().mockResolvedValueOnce(reply({ detail: 'Sin cupo' }, 409));
    vi.stubGlobal('fetch', fetcher);
    await expect(api.call('bookings', 'POST', {})).rejects.toThrow('Sin cupo');
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
});
