<script setup>
import { computed } from 'vue'
import StatusBadge from './StatusBadge.vue'
import PriorityBadge from './PriorityBadge.vue'

const props = defineProps({
  task: {
    type: Object,
    required: true
  },

  projectTitle: {
    type: String,
    default: 'Загальні'
  },

  editable: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits([
  'status-change',
  'priority-change',
  'task-select',
  'edit',
  'delete'
])

const statusSequence = [
  'todo',
  'progress',
  'done'
]

const prioritySequence = [
  'low',
  'medium',
  'high'
]

const categoryLabels = {
  study: 'Навчання',
  work: 'Робота',
  personal: 'Особисте'
}

const categoryLabel = computed(() =>
  categoryLabels[props.task.category] || 'Навчання'
)

const statusActionText = computed(() => {
  const labels = {
    todo: 'Взяти в роботу',
    progress: 'Завершити',
    done: 'Повернути в план'
  }

  return labels[props.task.status] || 'Змінити статус'
})

const formattedDate = computed(() => {
  if (!props.task.dueDate) {
    return 'Без терміну'
  }

  const date = new Date(
    `${props.task.dueDate}T12:00:00`
  )

  if (Number.isNaN(date.getTime())) {
    return 'Дата не визначена'
  }

  return new Intl.DateTimeFormat('uk-UA', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  }).format(date)
})

function changeStatus() {
  const index = statusSequence.indexOf(
    props.task.status
  )

  emit('status-change', {
    id: props.task.id,
    status: statusSequence[
      (index + 1) % statusSequence.length
    ]
  })
}

function changePriority() {
  const index = prioritySequence.indexOf(
    props.task.priority
  )

  emit('priority-change', {
    id: props.task.id,
    priority: prioritySequence[
      (index + 1) % prioritySequence.length
    ]
  })
}

function selectTask() {
  emit('task-select', {
    id: props.task.id,
    title: props.task.title
  })
}

function editTask() {
  emit('edit', props.task.id)
}

function requestDelete() {
  emit('delete', props.task.id)
}
</script>

<template>
  <f7-card class="tf3-task-card">
    <f7-card-content>
      <div class="tf3-card-heading">
        <h3 class="tf3-card-title">
          {{ task.title }}
        </h3>

        <StatusBadge :status="task.status" />
      </div>

      <p class="tf3-card-description">
        {{ task.description || 'Без опису' }}
      </p>

      <div class="tf3-card-meta">
        <div class="tf3-meta-item">
          <span class="tf3-meta-label">
            Пріоритет:
          </span>

          <PriorityBadge :priority="task.priority" />
        </div>

        <div class="tf3-meta-date">
          Термін: {{ formattedDate }}
        </div>
      </div>

      <div class="tf6-project-name">
        <span>Проєкт:</span>
        <strong>{{ projectTitle }}</strong>
      </div>

      <div class="tf4-card-category">
        <span>Категорія:</span>
        <strong>{{ categoryLabel }}</strong>
      </div>

      <div class="tf3-card-actions">
        <button
          type="button"
          class="tf3-action tf3-action--primary"
          @click="changeStatus"
        >
          {{ statusActionText }}
        </button>

        <button
          type="button"
          class="tf3-action"
          @click="changePriority"
        >
          Змінити пріоритет
        </button>

        <button
          type="button"
          class="tf3-action"
          @click="selectTask"
        >
          Вибрати завдання
        </button>

        <button
          v-if="editable"
          type="button"
          class="tf3-action"
          @click="editTask"
        >
          Редагувати
        </button>

        <button
          v-if="editable"
          type="button"
          class="tf3-action tf5-danger"
          @click="requestDelete"
        >
          Видалити
        </button>
      </div>
    </f7-card-content>
  </f7-card>
</template>

<style scoped>
.tf4-card-category,
.tf6-project-name {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
  font-size: 13px;
  color: #b7c9df;
}

.tf4-card-category strong {
  padding: 5px 10px;
  border-radius: 8px;
  background: #125d83;
  color: #ffffff;
  font-size: 12px;
}

.tf6-project-name strong {
  padding: 5px 10px;
  border-radius: 8px;
  background: #234568;
  color: #79dcff;
  font-size: 12px;
  overflow-wrap: anywhere;
}

.tf5-danger {
  background: #542937;
  border-color: #a64c60;
  color: #ffb5c3;
}

.tf5-danger:hover {
  background: #773244;
}

.tf3-card-title,
.tf3-card-description {
  overflow-wrap: anywhere;
}
</style>