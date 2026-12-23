<script setup>
import { computed, reactive, ref } from 'vue'
import { useTasksStore } from '../store/tasks.js'

const taskStore = useTasksStore()

const props = defineProps({
  task: {
    type: Object,
    default: null
  },
  projects: {
    type: Array,
    required: true
  },
  initialProject: {
    type: String,
    default: 'general'
  }
})

const emit = defineEmits(['save', 'cancel'])

const defaultForm = {
  title: '',
  description: '',
  status: 'todo',
  priority: 'medium',
  category: 'study',
  projectId: props.initialProject,
  dueDate: ''
}

const form = reactive({
  title: props.task?.title ?? '',
  description: props.task?.description ?? '',
  status: props.task?.status ?? 'todo',
  priority: props.task?.priority ?? 'medium',
  category: props.task?.category ?? 'study',
  projectId: props.task?.projectId ?? props.initialProject,
  dueDate: props.task?.dueDate ?? ''
})

const showErrors = ref(false)

const isEditing = computed(() => props.task !== null)

const statusLabels = {
  todo: 'Заплановано',
  progress: 'У роботі',
  done: 'Виконано'
}

const priorityLabels = {
  low: 'Низький',
  medium: 'Середній',
  high: 'Високий'
}

const categoryLabels = {
  study: 'Навчання',
  work: 'Робота',
  personal: 'Особисте'
}

const projectLabel = computed(() => {
  return props.projects.find(
    (project) => project.id === form.projectId
  )?.title ?? 'Загальні'
})

function getToday() {
  const today = new Date()

  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false
  }

  const date = new Date(value + 'T00:00:00Z')

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  )
}

function isDuplicateTitle(title) {
  const normalizedTitle = title
    .trim()
    .toLocaleLowerCase('uk-UA')

  return taskStore.tasks.some(
    (task) =>
      task.id !== props.task?.id &&
      task.title.trim().toLocaleLowerCase('uk-UA') ===
        normalizedTitle
  )
}

const errors = computed(() => {
  const result = {}

  const title = form.title.trim()
  const description = form.description.trim()

  if (!title) {
    result.title = 'Вкажіть назву завдання.'
  } else if (title.length < 3) {
    result.title = 'Мінімальна довжина назви — 3 символи.'
  } else if (title.length > 80) {
    result.title = 'Максимальна довжина назви — 80 символів.'
  } else if (isDuplicateTitle(title)) {
    result.title = 'Завдання з такою назвою вже існує.'
  }

  if (description.length > 500) {
    result.description = 'Опис не повинен перевищувати 500 символів.'
  }

  if (!['todo', 'progress', 'done'].includes(form.status)) {
    result.status = 'Оберіть статус завдання.'
  }

  if (!['low', 'medium', 'high'].includes(form.priority)) {
    result.priority = 'Оберіть пріоритет.'
  }

  if (!['study', 'work', 'personal'].includes(form.category)) {
    result.category = 'Оберіть категорію.'
  }

  if (!props.projects.some(
    (project) => project.id === form.projectId
  )) {
    result.projectId = 'Оберіть наявний проєкт.'
  }

  if (form.dueDate && !isValidDate(form.dueDate)) {
    result.dueDate = 'Укажіть коректну дату.'
  } else if (
    form.dueDate &&
    form.dueDate !== props.task?.dueDate &&
    form.dueDate < getToday()
  ) {
    result.dueDate = 'Дата завершення не може бути минулою.'
  }

  return result
})

function submitForm() {
  showErrors.value = true

  if (Object.keys(errors.value).length > 0) {
    return
  }

  emit('save', {
    id: props.task?.id ?? null,
    title: form.title.trim(),
    description: form.description.trim(),
    status: form.status,
    priority: form.priority,
    category: form.category,
    projectId: form.projectId,
    dueDate: form.dueDate
  })
}

function clearForm() {
  if (isEditing.value) return

  Object.assign(form, defaultForm)
  showErrors.value = false
}
</script>

<template>
  <div class="tf4-form-panel">
    <div class="tf4-form-heading">
      <div>
        <div class="tf3-eyebrow">
          TASKFLOW / FORM
        </div>

        <h2>
          {{ isEditing ? 'Редагування завдання' : 'Нове завдання' }}
        </h2>
      </div>

      <button
        type="button"
        class="tf4-close"
        @click="emit('cancel')"
      >
        Закрити
      </button>
    </div>

    <form
      class="tf4-form"
      novalidate
      @submit.prevent="submitForm"
    >
      <div class="tf4-field tf4-field--wide">
        <label for="tf4-title">
          Назва завдання *
        </label>

        <input
          id="tf4-title"
          v-model="form.title"
          type="text"
          maxlength="80"
          placeholder="Введіть назву завдання"
          required
        />

        <small>
          {{ form.title.length }} / 80 символів
        </small>

        <p
          v-if="showErrors && errors.title"
          class="tf4-error"
          role="alert"
        >
          {{ errors.title }}
        </p>
      </div>

      <div class="tf4-field tf4-field--wide">
        <label for="tf4-description">
          Опис завдання
        </label>

        <textarea
          id="tf4-description"
          v-model="form.description"
          rows="3"
          maxlength="500"
          placeholder="Введіть опис завдання"
        ></textarea>

        <small>
          Залишилося {{ 500 - form.description.length }} символів
        </small>

        <p
          v-if="showErrors && errors.description"
          class="tf4-error"
          role="alert"
        >
          {{ errors.description }}
        </p>
      </div>

      <div class="tf4-field">
        <label for="tf4-status">Статус *</label>

        <select id="tf4-status" v-model="form.status">
          <option value="todo">Заплановано</option>
          <option value="progress">У роботі</option>
          <option value="done">Виконано</option>
        </select>

        <p
          v-if="showErrors && errors.status"
          class="tf4-error"
        >
          {{ errors.status }}
        </p>
      </div>

      <div class="tf4-field">
        <label for="tf4-priority">Пріоритет *</label>

        <select id="tf4-priority" v-model="form.priority">
          <option value="low">Низький</option>
          <option value="medium">Середній</option>
          <option value="high">Високий</option>
        </select>

        <p
          v-if="showErrors && errors.priority"
          class="tf4-error"
        >
          {{ errors.priority }}
        </p>
      </div>

      <div class="tf4-field">
        <label for="tf4-category">Категорія *</label>

        <select id="tf4-category" v-model="form.category">
          <option value="study">Навчання</option>
          <option value="work">Робота</option>
          <option value="personal">Особисте</option>
        </select>

        <p
          v-if="showErrors && errors.category"
          class="tf4-error"
        >
          {{ errors.category }}
        </p>
      </div>

      <div class="tf4-field">
        <label for="tf4-project">Проєкт *</label>

        <select
          id="tf4-project"
          v-model="form.projectId"
          required
        >
          <option
            v-for="project in projects"
            :key="project.id"
            :value="project.id"
          >
            {{ project.title }}
          </option>
        </select>

        <p
          v-if="showErrors && errors.projectId"
          class="tf4-error"
          role="alert"
        >
          {{ errors.projectId }}
        </p>
      </div>

      <div class="tf4-field tf4-field--wide">
        <label for="tf4-date">
          Дата завершення
        </label>

        <input
          id="tf4-date"
          v-model="form.dueDate"
          type="date"
        />

        <small>
          Залиште порожнім для завдання без терміну.
        </small>

        <p
          v-if="showErrors && errors.dueDate"
          class="tf4-error"
          role="alert"
        >
          {{ errors.dueDate }}
        </p>
      </div>

      <div
        class="tf4-preview tf4-field--wide"
        aria-live="polite"
      >
        <strong>Попередній перегляд</strong>

        <p>
          {{ form.title || 'Назва нового завдання' }}
        </p>

        <span>
          {{ statusLabels[form.status] }} ·
          {{ priorityLabels[form.priority] }} ·
          {{ categoryLabels[form.category] }}
        </span>

        <p>Проєкт: {{ projectLabel }}</p>

        <span>
          Термін: {{ form.dueDate || 'Без терміну' }}
        </span>
      </div>

      <div class="tf4-actions tf4-field--wide">
        <button type="submit" class="tf4-save">
          {{ isEditing ? 'Зберегти зміни' : 'Створити завдання' }}
        </button>

        <button
          v-if="!isEditing"
          type="button"
          class="tf4-cancel"
          @click="clearForm"
        >
          Очистити
        </button>

        <button
          type="button"
          class="tf4-cancel"
          @click="emit('cancel')"
        >
          Скасувати
        </button>
      </div>
    </form>
  </div>
</template>