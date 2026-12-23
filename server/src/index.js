const tasks = [
  {
    id: 1,
    title: 'Перевірити роботу REST API',
    description: 'Тестове завдання із сервера',
    status: 'todo',
    priority: 'medium',
  },
];

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
}

export default {
  async fetch(request) {
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: corsHeaders,
      });
    }

    if (url.pathname === '/') {
      return json({
        name: 'TaskFlow API',
        status: 'ok',
      });
    }

    if (url.pathname === '/api/tasks') {
      if (request.method === 'GET') {
        return json(tasks);
      }

      if (request.method === 'POST') {
        let data;

        try {
          data = await request.json();
        } catch {
          return json({
            error: 'Некоректний формат JSON',
          }, 400);
        }

        if (
          !data ||
          typeof data.title !== 'string' ||
          !data.title.trim()
        ) {
          return json({
            error: 'Назва завдання обов’язкова',
          }, 400);
        }

        const status = data.status ?? 'todo';
        const priority = data.priority ?? 'medium';

        if (!['todo', 'progress', 'done'].includes(status)) {
          return json({
            error: 'Некоректний статус',
          }, 400);
        }

        if (!['low', 'medium', 'high'].includes(priority)) {
          return json({
            error: 'Некоректний пріоритет',
          }, 400);
        }

        const task = {
          id: crypto.randomUUID(),
          title: data.title.trim(),
          description:
            typeof data.description === 'string'
              ? data.description.trim()
              : '',
          status,
          priority,
        };

        tasks.push(task);

        return json(task, 201);
      }

      return json({
        error: 'Метод не підтримується',
      }, 405);
    }

    return json({
      error: 'Маршрут не знайдено',
    }, 404);
  },
};