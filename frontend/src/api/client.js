const API_PATH = '/api';
function normalizeBaseUrl(value) {
  return value.replace(/\/+$/, '');
}
function getCandidateBaseUrls() {
  var _a;
  const envBaseUrl = (_a = process.env.REACT_APP_API_URL) === null || _a === void 0 ? void 0 : _a.trim();
  const hostname = window.location.hostname || 'localhost';
  const candidates = [
    envBaseUrl,
    `http://${hostname}:8000${API_PATH}`,
    `http://${hostname}:8001${API_PATH}`,
    `http://localhost:8000${API_PATH}`,
    `http://localhost:8001${API_PATH}`,
    window.location.origin + API_PATH,
  ].filter((value) => Boolean(value));
  return Array.from(new Set(candidates.map(normalizeBaseUrl)));
}
const BASE_URLS = getCandidateBaseUrls();

function getToken() {
  return localStorage.getItem('token');
}

async function request(endpoint, options) {
  if (options === undefined) options = {};
  const token = getToken();
  const headers = Object.assign({ 'Content-Type': 'application/json' }, options.headers || {});
  if (token) headers['Authorization'] = 'Bearer ' + token;

  let res = null;
  let networkFailed = false;
  for (const baseUrl of BASE_URLS) {
    try {
      res = await fetch(baseUrl + endpoint, Object.assign({}, options, { headers }));
      break;
    } catch (e) {
      networkFailed = true;
    }
  }
  if (!res) {
    const portsTried = BASE_URLS
      .map((baseUrl) => {
      try {
        const url = new URL(baseUrl);
        return url.port || (url.protocol === 'https:' ? '443' : '80');
      } catch (e) {
        return null;
      }
    })
      .filter((port, index, ports) => Boolean(port) && ports.indexOf(port) === index);
    const portHint = portsTried.length > 0 ? ' on port ' + portsTried.join(' or ') : '';
    throw new Error(networkFailed
      ? `Cannot connect to server. Make sure the backend is running${portHint}.`
      : 'Cannot connect to server.');
  }

  if (res.status === 401) {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/login';
    throw new Error('Session expired. Please login again.');
  }

  if (!res.ok) {
    let errorMsg = 'Request failed';
    try {
      const err = await res.json();
      errorMsg = err.detail || errorMsg;
    } catch (_) {}
    throw new Error(errorMsg);
  }

  if (res.status === 204) return null;
  return res.json();
}

export const api = {
  get:    function(url)        { return request(url); },
  post:   function(url, body)  { return request(url, { method: 'POST',   body: JSON.stringify(body) }); },
  put:    function(url, body)  { return request(url, { method: 'PUT',    body: JSON.stringify(body) }); },
  patch:  function(url, body)  { return request(url, { method: 'PATCH',  body: JSON.stringify(body) }); },
  delete: function(url)        { return request(url, { method: 'DELETE' }); },
};
