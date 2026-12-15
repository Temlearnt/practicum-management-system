export const API_ROOT = `${(process.env.NEXT_PUBLIC_API_URL || '/api').replace(/\/$/, '')}/v1`;

let memoryAccessToken: string | null = null;

export function setMemoryAccessToken(token: string | null) {
  memoryAccessToken = token;
}

export function getMemoryAccessToken(): string | null {
  return memoryAccessToken;
}

export async function readApiError(response: Response) {
  const body = await response.json().catch(() => null);
  const message = body?.message;
  return Array.isArray(message)
    ? message.join(', ')
    : message || `Permintaan gagal (${response.status})`;
}

export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const url = path.startsWith('http')
    ? path
    : `${API_ROOT}${path.startsWith('/') ? path : `/${path}`}`;

  const headers = new Headers(init.headers);
  headers.set('X-Requested-With', 'SIPRAM-Portal');
  if (memoryAccessToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${memoryAccessToken}`);
  }
  if (!(init.body instanceof FormData) && init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  return fetch(url, {
    ...init,
    headers,
    credentials: 'include',
    cache: init.cache ?? 'no-store',
  });
}
