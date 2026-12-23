import {
  getHealth,
  getTasks as fetchTasks,
  getTask,
  validateTask
} from './taskflowApi.js';

export function checkApi() {
  return getHealth();
}

export async function getTasks(filters = {}) {
  const response = await fetchTasks(filters);

  return Array.isArray(response)
    ? response
    : response.data;
}

export { getTask, validateTask };