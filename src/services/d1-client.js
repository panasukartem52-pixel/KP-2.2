const base = (
  import.meta.env.VITE_D1_API_URL ||
  'http://127.0.0.1:8787'
).replace(/\/+$/, '');

async function request(path, method = 'GET', data) {
  const controller = new AbortController();

  const timeout = setTimeout(() => {
    controller.abort();
  }, 5000);

  const options = {
    method,
    signal: controller.signal,
    headers: {
      Accept: 'application/json',
    },
  };

  if (data !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(data);
  }

  try {
    let response;

    try {
      response = await fetch(`${base}/api${path}`, options);
    } catch {
      throw new Error(
        'Сервер недоступний. Перевірте підключення до TaskFlow API.'
      );
    }

    if (response.status === 204) {
      return null;
    }

    let payload;

    try {
      payload = await response.json();
    } catch {
      throw new Error(
        'Сервер недоступний або повернув некоректну відповідь.'
      );
    }

    if (!response.ok) {
      throw new Error(
        payload.error || `HTTP ${response.status}`
      );
    }

    return payload.data;
  } finally {
    clearTimeout(timeout);
  }
}

function resource(name) {
  const path = `/${name}`;
  const item = id => `${path}/${encodeURIComponent(id)}`;

  return {
    list: () => request(path),
    get: id => request(item(id)),
    create: data => request(path, 'POST', data),
    update: (id, data) => request(item(id), 'PUT', data),
    remove: id => request(item(id), 'DELETE'),
  };
}

export const projectsApi = resource('projects');
export const tasksApi = resource('tasks');