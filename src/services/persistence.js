import { reactive } from 'vue'
import { useTasksStore } from '../store/tasks.js'
import { useProjectsStore } from '../store/projects.js'
import { readSnapshot, writeSnapshot } from './database.js'

export const persistenceState = reactive({
  status: 'loading',
  error: '',
  canRetry: false,
  lastSavedAt: null
})

let taskStore = null
let projectStore = null
let lastRequested = ''
let pending = null
let writing = false
let scheduled = false

function snapshotText() {
  return JSON.stringify({
    tasks: taskStore.tasks,
    projects: projectStore.projects,
    nextId: taskStore.nextId,
    nextProjectId: projectStore.nextProjectId
  })
}

async function flushChanges() {
  if (writing) return

  writing = true

  try {
    while (pending !== null) {
      const current = pending

      pending = null

      persistenceState.lastSavedAt =
        await writeSnapshot(JSON.parse(current))
    }

    persistenceState.status = 'saved'
    persistenceState.error = ''
    persistenceState.canRetry = false

  } catch (error) {
    console.error(
      'TaskFlow: помилка збереження',
      error
    )

    persistenceState.status = 'error'
    persistenceState.error =
      'Зміни залишилися в пам’яті. Не закривайте вкладку.'

    persistenceState.canRetry = true

  } finally {
    writing = false
  }
}

function requestSave(force = false) {
  const text = snapshotText()

  if (!force && text === lastRequested) {
    return
  }

  lastRequested = text
  pending = text

  persistenceState.status = 'saving'
  persistenceState.error = ''
  persistenceState.canRetry = false

  void flushChanges()
}

function onStoreChanged() {
  if (scheduled) return

  scheduled = true

  queueMicrotask(() => {
    scheduled = false
    requestSave()
  })
}

export function retrySave() {
  if (persistenceState.canRetry) {
    requestSave(true)
  }
}

function nextCounter(stored, ids) {
  return ids.reduce(
    (next, id) => Math.max(next, id + 1),
    Number.isSafeInteger(stored) && stored > 0
      ? stored
      : 1
  )
}

export async function initializePersistence(pinia) {
  taskStore = useTasksStore(pinia)
  projectStore = useProjectsStore(pinia)

  try {
    const data = await readSnapshot()

    if (data.initialized === true) {
      const projectIds = data.projects.map(
        ({ id }) => {
          const match = /^project-(\d+)$/.exec(id)

          return match
            ? Number(match[1])
            : 0
        }
      )

      projectStore.$patch({
        projects: data.projects,
        nextProjectId: nextCounter(
          data.nextProjectId,
          projectIds
        )
      })

      taskStore.$patch({
        tasks: data.tasks,
        nextId: nextCounter(
          data.nextId,
          data.tasks.map(task => task.id)
        )
      })

      persistenceState.lastSavedAt =
        data.lastSavedAt ?? null

    } else if (
      data.tasks.length ||
      data.projects.length
    ) {
      throw new Error(
        'У наявній базі немає позначки initialized.'
      )
    }

    lastRequested = snapshotText()

    const options = {
      detached: true,
      flush: 'sync'
    }

    taskStore.$subscribe(
      onStoreChanged,
      options
    )

    projectStore.$subscribe(
      onStoreChanged,
      options
    )

    if (data.initialized === true) {
      persistenceState.status = 'saved'
    } else {
      pending = lastRequested

      persistenceState.status = 'saving'

      await flushChanges()
    }

  } catch (error) {
    console.error(
      'TaskFlow: помилка читання',
      error
    )

    persistenceState.status = 'error'

    persistenceState.error =
      'Локальні дані недоступні. Автозбереження вимкнено, щоб захистити попередні записи.'

    persistenceState.canRetry = false
  }
}