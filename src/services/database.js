import { openDB } from 'idb'

const DB_NAME = 'taskflow-db'
const DB_VERSION = 1

let databasePromise = null

export function getDatabase() {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(
      new Error('Цей браузер не підтримує IndexedDB.')
    )
  }

  if (!databasePromise) {
    databasePromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('tasks')) {
          db.createObjectStore('tasks', {
            keyPath: 'id'
          })
        }

        if (!db.objectStoreNames.contains('projects')) {
          db.createObjectStore('projects', {
            keyPath: 'id'
          })
        }

        if (!db.objectStoreNames.contains('metadata')) {
          db.createObjectStore('metadata')
        }
      },

      terminated() {
        databasePromise = null
      }
    }).catch((error) => {
      databasePromise = null
      throw error
    })
  }

  return databasePromise
}

export async function readSnapshot() {
  const db = await getDatabase()

  const tx = db.transaction(
    ['tasks', 'projects', 'metadata'],
    'readonly'
  )

  const metadata = tx.objectStore('metadata')

  const [
    tasks,
    projects,
    initialized,
    nextProjectId,
    nextId,
    lastSavedAt
  ] = await Promise.all([
    tx.objectStore('tasks').getAll(),
    tx.objectStore('projects').getAll(),
    metadata.get('initialized'),
    metadata.get('nextProjectId'),
    metadata.get('nextId'),
    metadata.get('lastSavedAt'),
    tx.done
  ])

  return {
    tasks,
    projects,
    initialized: initialized === true,
    nextProjectId,
    nextId,
    lastSavedAt
  }
}

export async function writeSnapshot(snapshot) {
  const db = await getDatabase()

  const tx = db.transaction(
    ['tasks', 'projects', 'metadata'],
    'readwrite'
  )

  const tasks = tx.objectStore('tasks')
  const projects = tx.objectStore('projects')
  const metadata = tx.objectStore('metadata')

  const lastSavedAt = new Date().toISOString()

  const requests = [tx.done]

  try {
    requests.push(tasks.clear(), projects.clear())

    for (const task of snapshot.tasks) {
      requests.push(tasks.add(task))
    }

    for (const project of snapshot.projects) {
      requests.push(projects.add(project))
    }

    requests.push(
      metadata.put(true, 'initialized'),
      metadata.put(
        snapshot.nextProjectId,
        'nextProjectId'
      ),
      metadata.put(snapshot.nextId, 'nextId'),
      metadata.put(lastSavedAt, 'lastSavedAt')
    )

    await Promise.all(requests)

    return lastSavedAt
  } catch (error) {
    try {
      tx.abort()
    } catch {
      // Транзакцію вже завершено
    }

    await Promise.allSettled(requests)
    throw error
  }
}