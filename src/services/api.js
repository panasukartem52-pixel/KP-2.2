const API_URL = 'https://taskflow-api.apanasyuk59.workers.dev';

async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));

    throw new Error(
      error.error || `HTTP error: ${response.status}`
    );
  }

  return response.json();
}

export function checkApi() {
  return request('/');
}

export function getTasks() {
  return request('/api/tasks');
}

export function createTask(task) {
  return request('/api/tasks', {
    method: 'POST',
    body: JSON.stringify(task),
  });
}