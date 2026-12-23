import { defineStore } from 'pinia'
import initialTasks from '../data/tasks.js'
import { useProjectsStore } from './projects.js'

const statuses = ['todo', 'progress', 'done']
const priorities = ['low', 'medium', 'high']
const categories = ['study', 'work', 'personal']

const weight = {
  high: 3,
  medium: 2,
  low: 1
}

const order = {
  progress: 0,
  todo: 1,
  done: 2
}

const newest = (a, b) => b.id - a.id

const priorityFirst = (a, b) =>
  weight[b.priority] - weight[a.priority] ||
  newest(a, b)

const lower = (value) =>
  String(value ?? '').trim().toLocaleLowerCase('uk-UA')

function percent(list) {
  if (!list.length) return 0

  const completed = list.filter(
    (task) => task.status === 'done'
  ).length

  return Math.round((completed / list.length) * 100)
}

function defaultFilters() {
  return {
    searchText: '',
    selectedStatus: 'all',
    selectedPriority: 'all',
    selectedProject: 'all',
    sortOrder: 'newest',
    onlyIncomplete: false,
    onlyWithoutDate: false
  }
}

function normalize(data, tasks, current = null) {
  if (!data || typeof data !== 'object') return null

  const title = String(data.title ?? '').trim()
  const description = String(data.description ?? '').trim()
  const dueDate = data.dueDate ?? ''
  const category = data.category ?? 'study'
  const priority = data.priority ?? 'medium'
  const status = data.status ?? 'todo'

  if (title.length < 3 || title.length > 80) {
    return null
  }

  if (description.length > 500) return null

  const duplicate = tasks.some(
    (task) =>
      task.id !== current?.id &&
      lower(task.title) === lower(title)
  )

  if (duplicate) return null

  if (!statuses.includes(status)) return null
  if (!priorities.includes(priority)) return null
  if (!categories.includes(category)) return null

  if (dueDate !== '') {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
      return null
    }

    const date = new Date(dueDate + 'T00:00:00Z')

    if (
      isNaN(date.getTime()) ||
      date.toISOString().slice(0, 10) !== dueDate
    ) {
      return null
    }

    const today = new Date()
    today.setHours(0, 0, 0, 0)

    if (
      dueDate !== current?.dueDate &&
      new Date(dueDate + 'T00:00:00') < today
    ) {
      return null
    }
  }

  const projectStore = useProjectsStore()

  const projectId = projectStore.projects.some(
    (project) => project.id === data.projectId
  )
    ? data.projectId
    : 'general'

  return {
    title,
    description,
    status,
    priority,
    category,
    dueDate,
    projectId
  }
}

export const useTasksStore = defineStore('tasks', {
  state: () => ({
    tasks: initialTasks.map((task) => ({
      ...task,
      category: task.category ?? 'study',
      projectId: task.projectId ?? 'general'
    })),

    nextId: Math.max(
      0,
      ...initialTasks.map((task) => task.id)
    ) + 1,

    ...defaultFilters()
  }),

  getters: {
    totalTasks: (state) => state.tasks.length,

    completedTasks: (state) =>
      state.tasks.filter(
        (task) => task.status === 'done'
      ).length,

    progressTasks: (state) =>
      state.tasks.filter(
        (task) => task.status === 'progress'
      ).length,

    plannedTasks: (state) =>
      state.tasks.filter(
        (task) => task.status === 'todo'
      ).length,

    completionPercent: (state) =>
      percent(state.tasks),

    activeTasks: (state) =>
      state.tasks
        .filter((task) => task.status !== 'done')
        .sort(priorityFirst)
        .slice(0, 3),

    visibleCompletedPercent() {
      return percent(this.visibleTasks)
    },

    visibleTasks(state) {
      const term = lower(state.searchText)

      const list = state.tasks.filter((task) => {
        const text = lower(
          task.title + ' ' + (task.description ?? '')
        )

        return (
          (!term || text.includes(term)) &&

          (state.selectedStatus === 'all' ||
            state.selectedStatus === task.status) &&

          (state.selectedPriority === 'all' ||
            state.selectedPriority === task.priority) &&

          (state.selectedProject === 'all' ||
            state.selectedProject === task.projectId) &&

          (!state.onlyIncomplete ||
            task.status !== 'done') &&

          (!state.onlyWithoutDate ||
            !task.dueDate)
        )
      })

      return list.sort((a, b) => {
        switch (state.sortOrder) {
          case 'priority':
            return priorityFirst(a, b)

          case 'title':
            return (
              a.title.localeCompare(b.title, 'uk-UA') ||
              a.id - b.id
            )

          case 'status':
            return (
              order[a.status] - order[b.status] ||
              newest(a, b)
            )

          case 'dueDate':
          case 'dueDateDesc':
            if (!a.dueDate || !b.dueDate) {
              return (
                Number(!!b.dueDate) -
                Number(!!a.dueDate) ||
                newest(a, b)
              )
            }

            return (
              (state.sortOrder === 'dueDate' ? 1 : -1) *
              a.dueDate.localeCompare(b.dueDate) ||
              newest(a, b)
            )

          default:
            return newest(a, b)
        }
      })
    }
  },

  actions: {
    addTask(data) {
      const values = normalize(data, this.tasks)

      if (!values) return false

      this.tasks.unshift({
        id: this.nextId++,
        ...values
      })

      return this.tasks[0]
    },

    updateTask(data) {
      const current = this.tasks.find(
        (task) => task.id === Number(data?.id)
      )

      if (!current) return false

      const values = normalize(
        { ...current, ...data },
        this.tasks,
        current
      )

      if (!values) return false

      Object.assign(current, values)

      return current
    },

    deleteTask(id) {
      const index = this.tasks.findIndex(
        (task) => task.id === Number(id)
      )

      if (index === -1) return false

      this.tasks.splice(index, 1)

      return true
    },

    setTaskStatus({ id, status }) {
      const task = this.tasks.find(
        (item) => item.id === Number(id)
      )

      if (!task || !statuses.includes(status)) {
        return false
      }

      task.status = status

      return true
    },

    setTaskPriority({ id, priority }) {
      const task = this.tasks.find(
        (item) => item.id === Number(id)
      )

      if (!task || !priorities.includes(priority)) {
        return false
      }

      task.priority = priority

      return true
    },

    startProject() {
      if (this.selectedProject === 'all') return 0

      let changed = 0

      for (const task of this.tasks) {
        if (
          task.projectId === this.selectedProject &&
          task.status !== 'progress'
        ) {
          task.status = 'progress'
          changed++
        }
      }

      return changed
    },

    resetFilters() {
      this.$patch(defaultFilters())
    }
  }
})