import { HttpError, json, body, text } from './http.js';

const statuses = ['todo', 'in_progress', 'done'];
const priorities = ['low', 'medium', 'high'];

function choice(value, values) {
  if (!values.includes(value)) {
    throw new HttpError(400, 'Invalid value');
  }
  return value;
}

function output(row, table) {
  return table === 'tasks'
    ? { ...row, project_id: row.projectId }
    : row;
}

async function values(db, table, data, owner) {
  if (table === 'projects') {
    return [
      text(data.name, 100),
      text(data.description ?? '', 2000, false),
    ];
  }

  const project = Object.hasOwn(data, 'project_id')
    ? data.project_id
    : data.projectId ?? null;

  if (project !== null) {
    if (typeof project !== 'string' ||
        !project.trim() || project.length > 128) {
      throw new HttpError(400, 'Invalid project');
    }

    const row = await db.prepare(`
      SELECT id FROM projects
      WHERE id = ? AND owner_id = ?
    `).bind(project, owner).first();

    if (!row) {
      throw new HttpError(404, 'Project not found');
    }
  }

  return [
    text(data.title, 150),
    text(data.description ?? '', 2000, false),
    choice(data.status ?? 'todo', statuses),
    choice(data.priority ?? 'medium', priorities),
    project,
  ];
}

export async function resourceRoute(request, db, path, owner) {
  const match = path.match(
    /^\/api\/(tasks|projects)(?:\/([^/]+))?$/
  );

  if (!match) {
    throw new HttpError(404, 'Not found');
  }

  const [, table, rawId] = match;
  const id = rawId ?? null;
  const method = request.method;

  const fields = table === 'projects'
    ? ['name', 'description']
    : ['title', 'description', 'status', 'priority', 'projectId'];

  if (method === 'GET' && id === null) {
    const { results } = await db.prepare(`
      SELECT * FROM ${table}
      WHERE owner_id = ?
      ORDER BY createdAt DESC
    `).bind(owner).all();

    return json(results.map(row => output(row, table)));
  }

  if (method === 'GET' && id !== null) {
    const row = await db.prepare(`
      SELECT * FROM ${table}
      WHERE id = ? AND owner_id = ?
    `).bind(id, owner).first();

    if (!row) {
      throw new HttpError(404, 'Not found');
    }

    return json(output(row, table));
  }

  if (method === 'POST' && id === null) {
    const v = await values(db, table, await body(request), owner);
    const stamp = new Date().toISOString();

    const columns = [
      'id', ...fields, 'owner_id', 'createdAt', 'updatedAt'
    ];

    const placeholders = columns.map(() => '?').join(', ');

    const row = await db.prepare(`
      INSERT INTO ${table} (${columns.join(', ')})
      VALUES (${placeholders})
      RETURNING *
    `).bind(
      crypto.randomUUID(), ...v, owner, stamp, stamp
    ).first();

    return json(output(row, table), 201);
  }

  if (method === 'PUT' && id !== null) {
    const existing = await db.prepare(`
      SELECT id FROM ${table}
      WHERE id = ? AND owner_id = ?
    `).bind(id, owner).first();

    if (!existing) {
      throw new HttpError(404, 'Not found');
    }

    const v = await values(db, table, await body(request), owner);

    const assignments = fields.map(f => `${f} = ?`).join(', ');

    const row = await db.prepare(`
      UPDATE ${table}
      SET ${assignments}, updatedAt = ?
      WHERE id = ? AND owner_id = ?
      RETURNING *
    `).bind(
      ...v, new Date().toISOString(), id, owner
    ).first();

    if (!row) {
      throw new HttpError(404, 'Not found');
    }

    return json(output(row, table));
  }

  if (method === 'DELETE' && id !== null) {
    if (table === 'projects') {
      const result = await db.prepare(`
        DELETE FROM projects
        WHERE id = ? AND owner_id = ?
          AND NOT EXISTS (
            SELECT 1 FROM tasks WHERE projectId = ?
          )
      `).bind(id, owner, id).run();

      if (result.meta.changes) {
        return json({ ok: true });
      }

      const project = await db.prepare(`
        SELECT id FROM projects
        WHERE id = ? AND owner_id = ?
      `).bind(id, owner).first();

      if (!project) {
        throw new HttpError(404, 'Not found');
      }

      throw new HttpError(409, 'Project is not empty');
    }

    const result = await db.prepare(`
      DELETE FROM tasks
      WHERE id = ? AND owner_id = ?
    `).bind(id, owner).run();

    if (!result.meta.changes) {
      throw new HttpError(404, 'Not found');
    }

    return json({ ok: true });
  }

  throw new HttpError(405, 'Method not allowed');
}
