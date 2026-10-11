export const API_ROOT = `${(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api').replace(/\/$/, '')}/v1`;

export async function readApiError(response: Response) {
  const body = await response.json().catch(() => null);
  const message = body?.message;
  return Array.isArray(message) ? message.join(', ') : message || `Permintaan gagal (${response.status})`;
}
