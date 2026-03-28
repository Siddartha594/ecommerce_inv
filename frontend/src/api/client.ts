const API_PATH = '/api';

function normalizeBaseUrl(value: string): string {
  return value.replace(/\/+$/, '');
}

function getCandidateBaseUrls(): string[] {
  const envBaseUrl = process.env.REACT_APP_API_URL?.trim();
  const hostname = window.location.hostname || 'localhost';
  const candidates = [
    envBaseUrl,
    `http://${hostname}:8000${API_PATH}`,
    `http://${hostname}:8001${API_PATH}`,
    `http://localhost:8000${API_PATH}`,
    `http://localhost:8001${API_PATH}`,
    window.location.origin + API_PATH,
  ].filter((value): value is string => Boolean(value));

  return Array.from(new Set(candidates.map(normalizeBaseUrl)));
}

const BASE_URLS = getCandidateBaseUrls();

function getToken(): string | null {
  return localStorage.getItem('token');
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = { 'Content-Type': 'application/json', ...(options.headers as Record<string, string> || {}) };
  if (token) headers['Authorization'] = 'Bearer ' + token;

  let res: Response | null = null;
  let networkFailed = false;

  for (const baseUrl of BASE_URLS) {
    try {
      res = await fetch(baseUrl + endpoint, { ...options, headers });
      break;
    } catch {
      networkFailed = true;
    }
  }

  if (!res) {
    const portsTried = BASE_URLS
      .map((baseUrl) => {
        try {
          const url = new URL(baseUrl);
          return url.port || (url.protocol === 'https:' ? '443' : '80');
        } catch {
          return null;
        }
      })
      .filter((port, index, ports): port is string => Boolean(port) && ports.indexOf(port) === index);

    const portHint = portsTried.length > 0 ? ' on port ' + portsTried.join(' or ') : '';
    throw new Error(
      networkFailed
        ? `Cannot connect to server. Make sure the backend is running${portHint}.`
        : 'Cannot connect to server.'
    );
  }

  if (res.status === 401) {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/login';
    throw new Error('Session expired. Please login again.');
  }

  if (!res.ok) {
    let errorMsg = 'Request failed';
    try { const err = await res.json(); errorMsg = err.detail || errorMsg; } catch { /* ignore */ }
    throw new Error(errorMsg);
  }

  if (res.status === 204) return null as unknown as T;
  return res.json() as Promise<T>;
}

export const api = {
  get:    <T>(url: string)              => request<T>(url),
  post:   <T>(url: string, body: unknown) => request<T>(url, { method: 'POST',  body: JSON.stringify(body) }),
  put:    <T>(url: string, body: unknown) => request<T>(url, { method: 'PUT',   body: JSON.stringify(body) }),
  patch:  <T>(url: string, body: unknown) => request<T>(url, { method: 'PATCH', body: JSON.stringify(body) }),
  delete: <T>(url: string)              => request<T>(url, { method: 'DELETE' }),
};
