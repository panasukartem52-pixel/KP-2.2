<script setup>
import { computed, ref } from 'vue'
import { storeToRefs } from 'pinia'

import AppTabbar from '../components/AppTabbar.vue'
import TaskCard from '../components/TaskCard.vue'

import { useTasksStore } from '../store/tasks.js'
import { useProjectsStore } from '../store/projects.js'

import '../css/task-components.css'
import '../css/task-list.css'

const taskStore = useTasksStore()
const projectStore = useProjectsStore()

const {
  totalTasks,
  completedTasks,
  progressTasks,
  plannedTasks,
  completionPercent,
  activeTasks
} = storeToRefs(taskStore)

const {
  projectStats,
  projectCount
} = storeToRefs(projectStore)

const selectedId = ref(null)

const selectedTask = computed(() =>
  taskStore.tasks.find(
    (task) => task.id === selectedId.value
  )
)

function handleTaskSelect(payload) {
  selectedId.value = payload.id
}
</script>

<template>
  <f7-page name="home" class="tf3-page">
    <f7-navbar title="TaskFlow">
      <f7-nav-right>
        <f7-link href="/about/">
          Про застосунок
        </f7-link>
      </f7-nav-right>
    </f7-navbar>

    <div class="tf3-container">
      <section class="tf3-hero">
        <div class="tf3-eyebrow">
          TASKFLOW / DASHBOARD
        </div>

        <h1>Панель керування</h1>

        <p>
          Контролюйте виконання завдань,
          керуйте проєктами та відстежуйте
          загальний прогрес.
        </p>
      </section>

              <f7-button
          href="/server-data/"
          fill
          style="margin-top: 16px;"
        >
          Серверні дані (Cloudflare D1)
        </f7-button>
      <section class="tf3-stat-grid">
        <div class="tf3-stat">
          <span class="tf3-stat-label">
            Усього завдань
          </span>

          <strong>{{ totalTasks }}</strong>
        </div>

        <div class="tf3-stat">
          <span class="tf3-stat-label">
            Заплановано
          </span>

          <strong>{{ plannedTasks }}</strong>
        </div>

        <div class="tf3-stat">
          <span class="tf3-stat-label">
            У роботі
          </span>

          <strong>{{ progressTasks }}</strong>
        </div>

        <div class="tf3-stat">
          <span class="tf3-stat-label">
            Виконано
          </span>

          <strong>{{ completedTasks }}</strong>
        </div>
      </section>

      <section class="tf3-progress-panel">
        <div class="tf3-progress-heading">
          <div>
            <div class="tf3-eyebrow">
              TASK PROGRESS
            </div>

            <h2>Прогрес виконання</h2>
          </div>

          <strong class="tf3-progress-percent">
            {{ completionPercent }}%
          </strong>
        </div>

        <div
          class="tf3-progress-track"
          role="progressbar"
          :aria-valuenow="completionPercent"
          aria-valuemin="0"
          aria-valuemax="100"
          aria-label="Прогрес виконання завдань"
        >
          <div
            class="tf3-progress-fill"
            :style="{ width: completionPercent + '%' }"
          ></div>
        </div>

        <p>
          Виконано {{ completedTasks }}
          із {{ totalTasks }} завдань
        </p>
      </section>

      <section class="tf5-panel tf6-summary">
        <div class="tf6-summary-heading">
          <div>
            <div class="tf3-eyebrow">
              PROJECT OVERVIEW
            </div>

            <h2>Прогрес за проєктами</h2>
          </div>

          <span class="tf6-project-count">
            Проєктів: {{ projectCount }}
          </span>
        </div>

        <div class="tf6-list">
          <div
            v-for="project in projectStats"
            :key="project.id"
            class="tf6-stat"
          >
            <strong>
              {{ project.title }}
            </strong>

            <span>
              Невиконаних: {{ project.remaining }}
              із {{ project.taskCount }}
            </span>

            <b>{{ project.percent }}%</b>

            <div class="tf6-progress-track">
              <div
                class="tf6-progress-fill"
                :style="{ width: project.percent + '%' }"
              ></div>
            </div>
          </div>
        </div>
      </section>

      <section class="tf3-section">
        <div class="tf3-section-heading">
          <div>
            <div class="tf3-eyebrow">
              PRIORITY TASKS
            </div>

            <h2>Актуальні завдання</h2>
          </div>

          <f7-button
            href="/tasks/"
            outline
            small
          >
            Переглянути всі
          </f7-button>
        </div>

        <div
          v-if="selectedTask"
          class="tf3-selected-task"
          role="status"
        >
          Вибрано завдання №{{ selectedTask.id }}:

          <strong>
            {{ selectedTask.title }}
          </strong>
        </div>

        <div
          v-if="activeTasks.length"
          class="tf3-task-grid"
        >
          <TaskCard
            v-for="task in activeTasks"
            :key="task.id"
            :task="task"
            :project-title="projectStore.projectTitle(task.projectId)"
            @status-change="taskStore.setTaskStatus"
            @priority-change="taskStore.setTaskPriority"
            @task-select="handleTaskSelect"
          />
        </div>

        <div v-else class="tf3-empty">
          {{ totalTasks === 0
            ? 'Наразі немає завдань.'
            : 'Усі завдання виконані!' }}
        </div>
      </section>
    </div>

    <AppTabbar active="home" />
  </f7-page>
</template>

<style scoped>
.tf3-progress-panel {
  margin-top: 18px;
  padding: 22px;
  background: #142237;
  border: 1px solid #263a52;
  border-radius: 14px;
}

.tf3-progress-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.tf3-progress-heading h2 {
  margin: 8px 0 16px;
  color: #ffffff;
  font-size: 21px;
}

.tf3-progress-percent {
  color: #58c7ef;
  font-size: 30px;
}

.tf3-progress-track {
  width: 100%;
  height: 12px;
  background: #253c60;
  border-radius: 20px;
  overflow: hidden;
}

.tf3-progress-fill {
  height: 100%;
  background: linear-gradient(
    90deg,
    #1688b6,
    #58c7ef
  );
  border-radius: 20px;
  transition: width 0.3s ease;
}

.tf3-progress-panel p {
  margin: 12px 0 0;
  color: #aabbd0;
  font-size: 13px;
}

.tf3-selected-task {
  margin-bottom: 16px;
  padding: 15px;
  background: #153d50;
  border: 1px solid #35b4e5;
  border-radius: 10px;
  color: #edf4ff;
  overflow-wrap: anywhere;
}

.tf6-summary-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 18px;
}

.tf6-summary-heading h2 {
  margin: 6px 0 0;
  color: #ffffff;
  font-size: 21px;
}

.tf6-project-count {
  padding: 8px 14px;
  border: 1px solid #395a7c;
  border-radius: 10px;
  background: #192d46;
  color: #59d2ff;
  font-weight: 600;
}

.tf6-progress-track {
  grid-column: 1 / -1;
  width: 100%;
  height: 7px;
  margin-top: 8px;
  border-radius: 12px;
  background: #253c60;
  overflow: hidden;
}

.tf6-progress-fill {
  height: 100%;
  background: linear-gradient(
    90deg,
    #1688b6,
    #58c7ef
  );
  border-radius: 12px;
  transition: width 0.3s ease;
}

@media (max-width: 680px) {
  .tf3-progress-panel {
    padding: 16px;
  }

  .tf3-progress-heading h2,
  .tf6-summary-heading h2 {
    font-size: 18px;
  }

  .tf3-progress-percent {
    font-size: 25px;
  }
}
</style>
