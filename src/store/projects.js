import { defineStore } from 'pinia'
import { useTasksStore } from './tasks.js'

export const useProjectsStore = defineStore('projects', {
  state: () => ({
    projects: [
      { id: 'general', title: 'Загальні' },
      { id: 'study', title: 'Навчання' },
      { id: 'personal', title: 'Особисті' }
    ],
    nextProjectId: 1
  }),

  getters: {
    projectCount: (state) => state.projects.length,

    projectTitle: (state) => (id) =>
      state.projects.find(
        (project) => project.id === id
      )?.title ?? 'Загальні',

    projectStats(state) {
      const taskStore = useTasksStore()

      return state.projects.map((project) => {
        const tasks = taskStore.tasks.filter(
          (task) => task.projectId === project.id
        )

        const completed = tasks.filter(
          (task) => task.status === 'done'
        ).length

        const taskCount = tasks.length

        return {
          ...project,
          taskCount,
          completed,
          remaining: taskCount - completed,
          percent: taskCount
            ? Math.round((completed / taskCount) * 100)
            : 0
        }
      })
    }
  },

  actions: {
    addProject(rawTitle) {
      const title = String(rawTitle ?? '')
        .trim()
        .replace(/\s+/g, ' ')

      if (title.length < 3 || title.length > 40) {
        return null
      }

      const duplicate = this.projects.some(
        (project) =>
          project.title.toLocaleLowerCase('uk-UA') ===
          title.toLocaleLowerCase('uk-UA')
      )

      if (duplicate) return null

      const project = {
        id: `project-${this.nextProjectId}`,
        title
      }

      this.nextProjectId++
      this.projects.push(project)

      return project
    }
  }
})