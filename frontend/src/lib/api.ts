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

export function apiUploadWithProgress(
  path: string,
  formData: FormData,
  onProgress?: (percent: number) => void,
): Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }> {
  const url = path.startsWith('http')
    ? path
    : `${API_ROOT}${path.startsWith('/') ? path : `/${path}`}`;

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url, true);
    xhr.withCredentials = true;
    xhr.setRequestHeader('X-Requested-With', 'SIPRAM-Portal');
    if (memoryAccessToken) {
      xhr.setRequestHeader('Authorization', `Bearer ${memoryAccessToken}`);
    }

    if (onProgress) {
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && event.total > 0) {
          onProgress(Math.min(100, Math.round((event.loaded / event.total) * 100)));
        }
      };
    }

    xhr.onload = () => {
      resolve({
        ok: xhr.status >= 200 && xhr.status < 300,
        status: xhr.status,
        json: async () => JSON.parse(xhr.responseText || '{}'),
      });
    };
    xhr.onerror = () => reject(new Error('Koneksi terputus saat mengunggah berkas.'));
    xhr.onabort = () => reject(new Error('Unggahan berkas dibatalkan.'));
    xhr.send(formData);
  });
}
