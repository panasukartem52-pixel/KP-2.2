import { randomUUID } from 'node:crypto';

const base = 'http://127.0.0.1:8787/api';
const unique = randomUUID().slice(0, 12);
const emailA = `api-a-${unique}@example.test`;
const emailB = `api-b-${unique}@example.test`;
const password = `Lab-${randomUUID()}!`;

const results = [];

async function request(method, path, token, data) {
  const response = await fetch(base + path, {
    method,
    headers: {
      Accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(data !== undefined
        ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(data !== undefined
      ? { body: JSON.stringify(data) } : {}),
  });

  return {
    status: response.status,
    data: await response.json().catch(() => null),
  };
}

function check(number, scenario, expected, actual, valid = true) {
  const passed = String(expected) === String(actual) && valid;

  results.push({
    No: number,
    Scenario: scenario,
    Expected: expected,
    Actual: actual,
    Result: passed ? 'PASS' : 'FAIL',
  });
}

try {
  let r = await request('POST', '/auth/register', null, {
    email: emailA, password,
  });

  check(1, 'Register', 201, r.status, !!r.data?.token);

  r = await request('POST', '/auth/register', null, {
    email: emailA, password,
  });

  check(2, 'Duplicate email', 409, r.status);

  r = await request('POST', '/auth/login', null, {
    email: emailA, password: 'Wrong-password-123!',
  });

  check(3, 'Wrong password', 401, r.status);

  r = await request('POST', '/auth/login', null, {
    email: emailA, password,
  });

  check(4, 'Login', 200, r.status, !!r.data?.token);

  const tokenA = r.data?.token;

  if (!tokenA) throw new Error('Account A login failed');

  r = await request('GET', '/tasks', null);

  check(5, 'No token', 401, r.status);

  r = await request('GET', '/auth/me', tokenA);

  check(6, 'Current user', 200, r.status, r.data?.email === emailA);

  const project = await request('POST', '/projects', tokenA, {
    name: 'API test project',
  });

  const projectId = project.data?.id;

  if (!projectId) throw new Error('Project creation failed');

  const taskData = {
    title: 'API test task',
    description: 'Security test',
    status: 'todo',
    priority: 'medium',
    project_id: projectId,
  };

  const task = await request('POST', '/tasks', tokenA, taskData);

  const taskId = task.data?.id;

  check(7, 'Create project and task',
    '201/201', `${project.status}/${task.status}`, !!taskId);

  if (!taskId) throw new Error('Task creation failed');

  r = await request('POST', '/auth/register', null, {
    email: emailB, password,
  });

  const tokenB = r.data?.token;

  if (!tokenB) throw new Error('Account B registration failed');

  r = await request('GET', '/tasks', tokenB);

  check(8, 'Private task list', 200, r.status,
    Array.isArray(r.data) && r.data.length === 0);

  r = await request('GET', `/tasks/${taskId}`, tokenB);

  check(9, 'Read foreign task', 404, r.status);

  r = await request('PUT', `/tasks/${taskId}`, tokenB, taskData);

  check(10, 'Edit foreign task', 404, r.status);

  r = await request('DELETE', `/tasks/${taskId}`, tokenB);

  check(11, 'Delete foreign task', 404, r.status);

  r = await request('POST', '/tasks', tokenB, taskData);

  check(12, 'Foreign project', 404, r.status);

  r = await request('PUT', `/tasks/${taskId}`, tokenA, {
    ...taskData,
    priority: 'high',
    status: 'in_progress',
  });

  check(13, 'Edit own task', 200, r.status,
    r.data?.priority === 'high');

  r = await request('DELETE', `/projects/${projectId}`, tokenA);

  check(14, 'Delete nonempty project', 409, r.status);

  r = await request('POST', '/auth/logout', tokenA);

  check(15, 'Logout', 200, r.status);

  r = await request('GET', '/auth/me', tokenA);

  check(16, 'Revoked token', 401, r.status);

  r = await request('GET', '/tasks', 'a'.repeat(64));

  check(17, 'Fake token', 401, r.status);

  console.table(results);

  const passed = results.filter(item => item.Result === 'PASS').length;

  console.log(`RESULT: ${passed}/17 tests passed`);

  const login = await request('POST', '/auth/login', null, {
    email: emailA, password,
  });

  if (login.data?.token) {
    const ownToken = login.data.token;
    const deletedTask = await request('DELETE', `/tasks/${taskId}`, ownToken);
    const deletedProject = await request('DELETE', `/projects/${projectId}`, ownToken);

    console.log('Extra: delete own task:', deletedTask.status);
    console.log('Extra: delete own project:', deletedProject.status);

    await request('POST', '/auth/logout', ownToken);
  }

  await request('POST', '/auth/logout', tokenB);

} catch (error) {
  console.table(results);
  console.error('TEST ERROR:', error.message);
  process.exitCode = 1;
}
