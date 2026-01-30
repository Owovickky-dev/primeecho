import { API_CONFIG } from '../../config/api';
import AsyncStorage from '@react-native-async-storage/async-storage';

const TOKEN_KEY = '@TradeWave:authToken';

export interface ApiError extends Error {
  status?: number;
}

async function getToken(): Promise<string> {
  try {
    return (await AsyncStorage.getItem(TOKEN_KEY)) ?? '';
  } catch {
    return '';
  }
}

export async function setToken(token: string): Promise<void> {
  await AsyncStorage.setItem(TOKEN_KEY, token);
}

export async function clearToken(): Promise<void> {
  await AsyncStorage.removeItem(TOKEN_KEY);
}

function buildUrl(path: string): string {
  const base = API_CONFIG.BASE_URL.replace(/\/$/, '');
  const p = path.startsWith('/') ? path : `/${path}`;
  return `${base}${p}`;
}

async function getHeaders(isFormData: boolean, requireAuth: boolean): Promise<Record<string, string>> {
  const headers: Record<string, string> = { Accept: 'application/json' };

  if (requireAuth) {
    const token = await getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  // Do NOT set Content-Type for FormData — React Native must set multipart boundary itself (Android will ERR_FAIL otherwise).
  if (!isFormData) headers['Content-Type'] = 'application/json';

  return headers;
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const ct = res.headers.get('content-type');
      if (ct?.includes('application/json')) {
        const data = await res.json();
        message = data.message ?? data.error ?? message;
      } else {
        message = (await res.text()) || message;
      }
    } catch {}
    const err = new Error(message) as ApiError;
    err.status = res.status;
    throw err;
  }

  if (res.status === 204) return undefined as T;
  const ct = res.headers.get('content-type');
  if (ct?.includes('application/json')) return res.json() as Promise<T>;
  return res.text() as unknown as Promise<T>;
}

// FormData uploads (e.g. create product with images) need longer timeout for slow networks and server cold start
const TIMEOUT_MS_JSON = 30000;
const TIMEOUT_MS_FORM = 120000;

function normalizeNetworkError(e: unknown): Error {
  const err = e as Error & { name?: string };
  if (err?.name === 'AbortError') {
    return new Error('Request timed out. The server may be waking up - please try again.') as ApiError;
  }
  const msg = err?.message ?? String(e);
  if (typeof msg === 'string' && (msg.includes('Network request failed') || msg.toLowerCase().includes('network error') || msg.toLowerCase().includes('failed to fetch'))) {
    return new Error('Network error. Check your connection and try again.') as ApiError;
  }
  return err instanceof Error ? (err as ApiError) : new Error(String(e)) as ApiError;
}

async function request<T>(
  method: string,
  path: string,
  body?: any,
  opts: { isFormData?: boolean; requireAuth?: boolean } = {}
): Promise<T> {
  const isFormData = body instanceof FormData || opts.isFormData === true;
  const requireAuth = opts.requireAuth !== false;

  const url = buildUrl(path);
  const headers = await getHeaders(isFormData, requireAuth);

  const timeoutMs = isFormData ? TIMEOUT_MS_FORM : TIMEOUT_MS_JSON;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  const init: RequestInit = {
    method,
    headers,
    body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
    signal: controller.signal,
  };

  try {
    const res = await fetch(url, init);
    clearTimeout(timeoutId);
    return await handleResponse<T>(res);
  } catch (e) {
    clearTimeout(timeoutId);
    throw normalizeNetworkError(e);
  }
}

// --- Public API (same shape as before) ---

export const apiService = {
  getToken,

  get<T>(endpoint: string, options?: { requireAuth?: boolean }): Promise<T> {
    return request<T>('GET', endpoint, undefined, options);
  },

  post<T>(endpoint: string, body?: any, options?: { isFormData?: boolean; requireAuth?: boolean }): Promise<T> {
    return request<T>('POST', endpoint, body, options);
  },

  patch<T>(endpoint: string, body?: any, options?: { isFormData?: boolean; requireAuth?: boolean }): Promise<T> {
    return request<T>('PATCH', endpoint, body, options);
  },

  put<T>(endpoint: string, body?: any, options?: { isFormData?: boolean; requireAuth?: boolean }): Promise<T> {
    return request<T>('PUT', endpoint, body, options);
  },

  delete<T>(endpoint: string, body?: any, options?: { requireAuth?: boolean }): Promise<T> {
    return request<T>('DELETE', endpoint, body, options);
  },

  postFormData<T>(endpoint: string, formData: FormData, options?: { requireAuth?: boolean }): Promise<T> {
    return request<T>('POST', endpoint, formData, { ...options, isFormData: true });
  },

  patchFormData<T>(endpoint: string, formData: FormData, options?: { requireAuth?: boolean }): Promise<T> {
    return request<T>('PATCH', endpoint, formData, { ...options, isFormData: true });
  },

  setToken,
  clearToken,
};
