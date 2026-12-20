import { Injectable, signal } from '@angular/core';
export interface Session {
  accessToken: string;
  role: string;
  displayName: string;
  id: string;
}
@Injectable({ providedIn: 'root' })
export class Api {
  readonly session = signal<Session | null>(null);
  private renewal?: Promise<boolean>;
  private async auth(path: string, body: unknown) {
    const csrf = await fetch('/api/v1/auth/csrf', { cache: 'no-store' });
    const { token } = await csrf.json();
    return fetch('/api/v1/auth/' + path, {
      method: 'POST',
      headers: { 'X-XSRF-TOKEN': token, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  }
  async login(email: string, password: string) {
    const response = await this.auth('login', { email, password });
    if (!response.ok)
      throw new Error(
        response.status === 429 ? 'Espera un minuto.' : 'Revisa el correo y la contraseña.',
      );
    this.session.set(await response.json());
  }
  renew() {
    this.renewal ??= this.auth('refresh', {})
      .then(async (r) => {
        this.session.set(r.ok ? await r.json() : null);
        return r.ok;
      })
      .finally(() => {
        this.renewal = undefined;
      });
    return this.renewal;
  }
  async logout() {
    const r = await this.auth('logout', {});
    if (!r.ok) throw new Error('No se pudo cerrar la sesión.');
    this.session.set(null);
  }
  async all<T>(path: string): Promise<T[]> {
    const rows: T[] = [];
    let page = 0;
    for (;;) {
      const url = path + (path.includes('?') ? '&' : '?') + 'size=100&page=' + page++;
      const result = await this.call<{ items: T[]; total: number } | T[]>(url);
      if (Array.isArray(result)) return result;
      rows.push(...result.items);
      if (!result.items.length || rows.length >= result.total) return rows;
    }
  }
  async call<T>(
    path: string,
    method = 'GET',
    body?: unknown,
    headers: Record<string, string> = {},
  ): Promise<T> {
    const request = () =>
      fetch('/api/v1/' + path, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + this.session()?.accessToken,
          ...headers,
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    let response = await request();
    if (response.status === 401 && (await this.renew())) response = await request();
    if (!response.ok) {
      const p = await response.json().catch(() => ({}));
      throw Object.assign(new Error(p.detail ?? 'Solicitud rechazada (' + response.status + ').'), {
        status: response.status,
      });
    }
    return response.status === 204 ? (undefined as T) : response.json();
  }
}
export function home(role: string) {
  if (role === 'ADMIN') return '/admin/agenda';
  if (role === 'INSTRUCTOR') return '/instructor/agenda';
  return '/alumno/inicio';
}
