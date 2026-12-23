<script setup>
import { computed, nextTick, ref } from 'vue'
import { storeToRefs } from 'pinia'

import AppTabbar from '../components/AppTabbar.vue'
import TaskCard from '../components/TaskCard.vue'
import TaskForm from '../components/TaskForm.vue'
import TaskListControls from '../components/TaskListControls.vue'

import { useTasksStore } from '../store/tasks.js'
import { useProjectsStore } from '../store/projects.js'

import { persistenceState, retrySave } from '../services/persistence.js'

import '../css/task-components.css'
import '../css/persistence.css'
import '../css/task-form.css'
import '../css/task-list.css'

const taskStore = useTasksStore()
const projectStore = useProjectsStore()

const {
  tasks,
  visibleTasks,
  searchText,
  selectedStatus,
  selectedPriority,
  selectedProject,
  sortOrder,
  onlyIncomplete,
  onlyWithoutDate,
  visibleCompletedPercent
} = storeToRefs(taskStore)

const {
  projects,
  projectStats
} = storeToRefs(projectStore)

const selectedTask = ref(null)
const formVisible = ref(false)
const editingId = ref(null)
const formAnchor = ref(null)
const feedback = ref('')

const newProjectTitle = ref('')
const projectError = ref('')

const editingTask = computed(() =>
  tasks.value.find(
    (task) => task.id === editingId.value
  ) ?? null
)

const currentProject = computed(() =>
  projectStats.value.find(
    (project) => project.id === selectedProject.value
  )
)

function createProject() {
  const project = projectStore.addProject(
    newProjectTitle.value
  )

  if (!project) {
    projectError.value =
      'Введіть унікальну назву проєкту від 3 до 40 символів.'
    return
  }

  newProjectTitle.value = ''
  projectError.value = ''

  taskStore.resetFilters()

  selectedProject.value = project.id

  feedback.value =
    `Проєкт «${project.title}» успішно створено.`
}

function selectProject(id) {
  selectedProject.value =
    selectedProject.value === id ? 'all' : id
}

function startAll() {
  const project = currentProject.value

  if (!project || !project.taskCount) return

  const confirmed = window.confirm(
    `Перевести всі завдання проєкту «${project.title}» ` +
    `у статус «У роботі», включно з виконаними?`
  )

  if (!confirmed) return

  const changed = taskStore.startProject()

  feedback.value =
    `Змінено завдань: ${changed}.`
}

function handleTaskSelect(payload) {
  selectedTask.value = payload
}

async function scrollToForm() {
  await nextTick()

  formAnchor.value?.scrollIntoView({
    behavior: 'smooth',
    block: 'start'
  })
}

async function startCreate() {
  editingId.value = null
  formVisible.value = true
  feedback.value = ''

  await scrollToForm()
}

async function startEdit(id) {
  const task = tasks.value.find(
    (item) => item.id === Number(id)
  )

  if (!task) return

  editingId.value = task.id
  formVisible.value = true
  feedback.value = ''

  await scrollToForm()
}

function cancelForm() {
  formVisible.value = false
  editingId.value = null
}

function saveTask(data) {
  const isEditing = editingId.value !== null

  const saved = isEditing
    ? taskStore.updateTask({
        ...data,
        id: editingId.value
      })
    : taskStore.addTask(data)

  if (!saved) {
    feedback.value =
      'Не вдалося зберегти завдання. Перевірте введені дані.'
    return
  }

  feedback.value = isEditing
    ? `Завдання «${saved.title}» оновлено.`
    : `Завдання «${saved.title}» створено.`

  if (selectedTask.value?.id === saved.id) {
    selectedTask.value = {
      id: saved.id,
      title: saved.title
    }
  }

  cancelForm()

  taskStore.resetFilters()

  if (saved.projectId !== 'general') {
    selectedProject.value = saved.projectId
  }
}

function handleDelete(id) {
  const task = tasks.value.find(
    (item) => item.id === Number(id)
  )

  if (!task) return

  const confirmed = window.confirm(
    `Видалити завдання «${task.title}»?`
  )

  if (!confirmed) return

  const deleted = taskStore.deleteTask(task.id)

  if (!deleted) {
    feedback.value = 'Не вдалося видалити завдання.'
    return
  }

  if (editingId.value === task.id) {
    cancelForm()
  }

  if (selectedTask.value?.id === task.id) {
    selectedTask.value = null
  }

  feedback.value =
    `Завдання «${task.title}» видалено.`
}
</script>

<template>
  <f7-page name="tasks" class="tf3-page">
    <f7-navbar title="Мої завдання" />

    <div class="tf3-container">
      <section class="tf3-hero">
        <div class="tf3-eyebrow">
          TASKFLOW / TASK MANAGER
        </div>

        <h1>Завдання та проєкти</h1>

        <p>
          Створюйте проєкти, керуйте завданнями
          та контролюйте виконання.
        </p>

        <button
          type="button"
          class="tf4-new-task"
          @click="startCreate"
        >
          + Додати завдання
        </button>
      </section>

      <section
        class="tf7-persistence"
        :class="'tf7-persistence--' + persistenceState.status"
        role="status"
        aria-live="polite"
      >
        <strong>Локальне збереження</strong>

        <span v-if="persistenceState.status === 'loading'">
          Завантаження…
        </span>

        <span v-else-if="persistenceState.status === 'saving'">
          Збереження…
        </span>

        <span v-else-if="persistenceState.status === 'saved'">
          Усі зміни збережено

          <time
            v-if="persistenceState.lastSavedAt"
            :datetime="persistenceState.lastSavedAt"
          >
            {{ new Date(persistenceState.lastSavedAt).toLocaleString('uk-UA') }}
          </time>
        </span>

        <span v-else>
          {{ persistenceState.error }}
        </span>

        <button
          v-if="persistenceState.canRetry"
          type="button"
          class="tf5-btn tf5-btn--primary"
          @click="retrySave"
        >
          Повторити збереження
        </button>
      </section>

      <section
        class="tf5-panel tf6-project-panel"
        aria-label="Проєкти"
      >
        <h2>Мої проєкти</h2>

        <div class="tf6-list">
          <button
            v-for="project in projectStats"
            :key="project.id"
            type="button"
            class="tf6-stat"
            :aria-pressed="selectedProject === project.id"
            @click="selectProject(project.id)"
          >
            <strong>
              {{ project.title }}
            </strong>

            <span>
              Виконано: {{ project.completed }}
              з {{ project.taskCount }}
            </span>

            <b>{{ project.percent }}%</b>
          </button>
        </div>

        <form
          class="tf6-create"
          @submit.prevent="createProject"
        >
          <label>
            Назва нового проєкту

            <input
              v-model="newProjectTitle"
              type="text"
              maxlength="40"
              placeholder="Наприклад, Лабораторні"
              @input="projectError = ''"
            />
          </label>

          <button
            type="submit"
            class="tf5-btn tf5-btn--primary"
          >
            Створити проєкт
          </button>
        </form>

        <p
          v-if="projectError"
          class="tf5-error"
          role="alert"
        >
          {{ projectError }}
        </p>

        <button
          v-if="currentProject?.taskCount"
          type="button"
          class="tf5-btn tf6-bulk"
          @click="startAll"
        >
          Взяти всі завдання проєкту
          «{{ currentProject.title }}» у роботу
        </button>
      </section>

      <p
        v-if="feedback"
        class="tf4-feedback"
        role="status"
      >
        {{ feedback }}
      </p>

      <section
        v-if="formVisible"
        ref="formAnchor"
        class="tf4-form-section"
      >
        <TaskForm
          :key="editingId ?? 'new'"
          :task="editingTask"
          :projects="projects"
          :initial-project="currentProject?.id ?? 'general'"
          @save="saveTask"
          @cancel="cancelForm"
        />
      </section>

      <TaskListControls
        :projects="projects"
        v-model:search="searchText"
        v-model:status="selectedStatus"
        v-model:priority="selectedPriority"
        v-model:project="selectedProject"
        v-model:sort="sortOrder"
        v-model:onlyIncomplete="onlyIncomplete"
        v-model:onlyWithoutDate="onlyWithoutDate"
        @reset="taskStore.resetFilters()"
      />

      <section class="tf3-section">
        <div class="tf3-section-heading">
          <div>
            <div class="tf3-eyebrow">
              TASK LIST
            </div>

            <h2>Список завдань</h2>
          </div>

          <div class="tf3-counter tf5-results">
            <span>
              Показано: {{ visibleTasks.length }}
              із {{ tasks.length }}
            </span>

            <strong>
              Виконано: {{ visibleCompletedPercent }}%
            </strong>
          </div>
        </div>

        <div
          v-if="selectedTask"
          class="tf3-selected-task"
          role="status"
        >
          Вибрано завдання №{{ selectedTask.id }}:
          <strong>{{ selectedTask.title }}</strong>
        </div>

        <div
          v-if="visibleTasks.length"
          class="tf3-task-grid"
        >
          <TaskCard
            v-for="task in visibleTasks"
            :key="task.id"
            :task="task"
            :project-title="projectStore.projectTitle(task.projectId)"
            :editable="true"
            @status-change="taskStore.setTaskStatus"
            @priority-change="taskStore.setTaskPriority"
            @task-select="handleTaskSelect"
            @edit="startEdit"
            @delete="handleDelete"
          />
        </div>

        <div
          v-else-if="tasks.length === 0"
          class="tf5-empty"
        >
          <h3>Список завдань порожній</h3>

          <p>
            Створіть нове завдання, щоб почати роботу.
          </p>

          <button
            type="button"
            class="tf5-btn"
            @click="startCreate"
          >
            + Створити завдання
          </button>
        </div>

        <div
          v-else
          class="tf5-empty"
        >
          <h3>Завдань не знайдено</h3>

          <p>
            За поточними умовами пошуку
            та фільтрації завдань немає.
          </p>

          <button
            type="button"
            class="tf5-btn"
            @click="taskStore.resetFilters()"
          >
            Показати всі завдання
          </button>
        </div>
      </section>
    </div>

    <AppTabbar active="tasks" />
  </f7-page>
</template>

<style scoped>
.tf3-selected-task {
  margin-bottom: 16px;
  padding: 15px;
  background: #153d50;
  border: 1px solid #35b4e5;
  border-radius: 10px;
  color: #edf4ff;
}

.tf5-results {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 10px;
  padding: 10px 14px;
  border: 1px solid #395a7c;
  border-radius: 10px;
  background: #192d46;
  color: #e7f3ff;
  font-size: 12px;
}

.tf5-results strong {
  color: #59d2ff;
  font-weight: 700;
}

.tf5-empty {
  padding: 26px;
  border: 1px dashed #527090;
  border-radius: 14px;
  color: #dae7f6;
  text-align: center;
}

.tf5-empty h3 {
  margin: 0 0 12px;
  color: #ffffff;
  font-size: 20px;
}

.tf5-empty p {
  margin: 0 0 14px;
  color: #b7c9df;
  line-height: 1.6;
}

.tf5-empty .tf5-btn {
  margin-top: 12px;
}
</style>