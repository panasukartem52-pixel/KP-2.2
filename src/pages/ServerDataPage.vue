<template>
  <f7-page name="server-data" class="tf3-page">
    <f7-navbar title="Серверні дані" back-link="Назад" />

    <f7-block class="server-data">

      <div class="hero">
        <small>TASKFLOW / CLOUDFLARE D1</small>
        <h1>Серверні дані</h1>
        <p>Керування проєктами та завданнями через REST API.</p>

        <button class="primary" :disabled="busy" @click="load">
          Оновити дані
        </button>
      </div>

      <div v-if="error" class="error" role="alert">
        {{ error }}
      </div>

      <div v-if="message" class="success" role="status">
        {{ message }}
      </div>

      <p v-if="busy">Завантаження...</p>

      <div class="statistics">
        <div>
          <strong>{{ projects.length }}</strong>
          <span>Проєкти</span>
        </div>

        <div>
          <strong>{{ tasks.length }}</strong>
          <span>Завдання</span>
        </div>

        <div>
          <strong>{{ completed }}</strong>
          <span>Виконано</span>
        </div>
      </div>

      <section class="d1-panel">
        <h2>Проєкти</h2>

        <form @submit.prevent="saveProject">

          <label>
            Назва проєкту
            <input
              v-model.trim="project.name"
              required
              maxlength="100"
              placeholder="Введіть назву проєкту"
            />
          </label>

          <label>
            Опис
            <textarea
              v-model="project.description"
              maxlength="2000"
              placeholder="Опис проєкту"
            />
          </label>

          <div class="actions">
            <button class="primary" :disabled="busy">
              {{ projectId ? 'Зберегти' : '+ Додати проєкт' }}
            </button>

            <button
              type="button"
              :disabled="busy"
              @click="resetProject"
            >
              Скасувати
            </button>
          </div>

        </form>

        <p v-if="!projects.length">Проєктів поки немає.</p>

        <article v-for="p in projects" :key="p.id">
          <h3>{{ p.name }}</h3>
          <p>{{ p.description }}</p>

          <small>ID: {{ p.id }}</small>

          <div class="actions">
            <button :disabled="busy" @click="editProject(p)">
              Редагувати
            </button>

            <button
              class="danger"
              :disabled="busy"
              @click="removeProject(p)"
            >
              Видалити
            </button>
          </div>
        </article>
      </section>

      <section class="d1-panel">
        <h2>Завдання</h2>

        <form @submit.prevent="saveTask">

          <label>
            Назва завдання
            <input
              v-model.trim="task.title"
              required
              maxlength="150"
              placeholder="Введіть назву завдання"
            />
          </label>

          <label>
            Опис
            <textarea
              v-model="task.description"
              maxlength="2000"
              placeholder="Опис завдання"
            />
          </label>

          <label>
            Статус
            <select v-model="task.status">
              <option value="todo">До виконання</option>
              <option value="in_progress">У роботі</option>
              <option value="done">Виконано</option>
            </select>
          </label>

          <label>
            Пріоритет
            <select v-model="task.priority">
              <option value="low">Низький</option>
              <option value="medium">Середній</option>
              <option value="high">Високий</option>
            </select>
          </label>

          <label>
            Проєкт
            <select v-model="task.projectId">
              <option :value="null">Без проєкту</option>

              <option
                v-for="p in projects"
                :key="p.id"
                :value="p.id"
              >
                {{ p.name }}
              </option>
            </select>
          </label>

          <div class="actions">
            <button class="primary" :disabled="busy">
              {{ taskId ? 'Зберегти' : '+ Додати завдання' }}
            </button>

            <button
              type="button"
              :disabled="busy"
              @click="resetTask"
            >
              Скасувати
            </button>
          </div>

        </form>

        <p v-if="!tasks.length">Завдань поки немає.</p>

        <article v-for="t in tasks" :key="t.id">

          <h3>{{ t.title }}</h3>
          <p>{{ t.description }}</p>

          <div class="task-info">
            <span class="status" :class="t.status">
              {{ statuses[t.status] }}
            </span>

            <span>
              Пріоритет: {{ priorities[t.priority] }}
            </span>
          </div>

          <p>Проєкт: {{ projectName(t.projectId) }}</p>

          <small>ID: {{ t.id }}</small>

          <div class="actions">
            <button :disabled="busy" @click="editTask(t)">
              Редагувати
            </button>

            <button
              class="danger"
              :disabled="busy"
              @click="removeTask(t)"
            >
              Видалити
            </button>
          </div>

        </article>
      </section>

    </f7-block>
  </f7-page>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { projectsApi, tasksApi } from '../services/d1-client.js';

const projects = ref([]);
const tasks = ref([]);

const busy = ref(false);
const error = ref('');
const message = ref('');

const projectId = ref(null);
const taskId = ref(null);

const statuses = {
  todo: 'До виконання',
  in_progress: 'У роботі',
  done: 'Виконано',
};

const priorities = {
  low: 'Низький',
  medium: 'Середній',
  high: 'Високий',
};

const completed = computed(
  () => tasks.value.filter(t => t.status === 'done').length
);

const newProject = () => ({
  name: '',
  description: '',
});

const newTask = () => ({
  title: '',
  description: '',
  status: 'todo',
  priority: 'medium',
  projectId: null,
});

const project = ref(newProject());
const task = ref(newTask());

async function execute(action) {
  if (busy.value) return;

  busy.value = true;
  error.value = '';
  message.value = '';

  try {
    await action();
  } catch (e) {
    error.value = e.message;
  } finally {
    busy.value = false;
  }
}

async function refresh() {
  const [p, t] = await Promise.all([
    projectsApi.list(),
    tasksApi.list(),
  ]);

  projects.value = p;
  tasks.value = t;

  if (
    task.value.projectId &&
    !p.some(x => x.id === task.value.projectId)
  ) {
    task.value.projectId = null;
  }
}

const load = () => execute(async () => {
  await refresh();
  message.value = 'Дані успішно отримано з Cloudflare D1.';
});

onMounted(load);

function resetProject() {
  projectId.value = null;
  project.value = newProject();
}

function resetTask() {
  taskId.value = null;
  task.value = newTask();
}

function editProject(p) {
  projectId.value = p.id;

  project.value = {
    name: p.name,
    description: p.description,
  };
}

function editTask(t) {
  taskId.value = t.id;

  task.value = {
    title: t.title,
    description: t.description,
    status: t.status,
    priority: t.priority,
    projectId: t.projectId,
  };
}

function projectName(id) {
  return projects.value.find(p => p.id === id)?.name
    || 'Без проєкту';
}

const saveProject = () => execute(async () => {
  if (projectId.value) {
    await projectsApi.update(projectId.value, project.value);
    message.value = 'Проєкт оновлено.';
  } else {
    await projectsApi.create(project.value);
    message.value = 'Проєкт успішно створено.';
  }

  resetProject();
  await refresh();
});

const saveTask = () => execute(async () => {
  if (taskId.value) {
    await tasksApi.update(taskId.value, task.value);
    message.value = 'Завдання оновлено.';
  } else {
    await tasksApi.create(task.value);
    message.value = 'Завдання успішно створено.';
  }

  resetTask();
  await refresh();
});

function removeProject(p) {
  if (!window.confirm(`Видалити проєкт "${p.name}"?`)) {
    return;
  }

  return execute(async () => {
    await projectsApi.remove(p.id);

    if (projectId.value === p.id) {
      resetProject();
    }

    await refresh();
    message.value = 'Проєкт видалено.';
  });
}

function removeTask(t) {
  if (!window.confirm(`Видалити завдання "${t.title}"?`)) {
    return;
  }

  return execute(async () => {
    await tasksApi.remove(t.id);

    if (taskId.value === t.id) {
      resetTask();
    }

    await refresh();
    message.value = 'Завдання видалено.';
  });
}
</script>

<style scoped>
.server-data {
  max-width: 1000px;
  margin: 20px auto;
  color: #e2e8f0;
}

.hero,
.d1-panel {
  background: #162235;
  border: 1px solid #314764;
  border-radius: 14px;
  padding: 20px;
  margin-bottom: 18px;
}

.hero small {
  color: #38bdf8;
  letter-spacing: 2px;
  font-weight: bold;
}

.hero h1 {
  margin: 12px 0;
  font-size: 28px;
}

.d1-panel h2 {
  color: #38bdf8;
  margin-top: 0;
}

.statistics {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  margin-bottom: 18px;
}

.statistics div {
  background: #162235;
  border: 1px solid #314764;
  border-radius: 12px;
  padding: 16px;
  text-align: center;
}

.statistics strong {
  display: block;
  font-size: 28px;
  color: #38bdf8;
}

.statistics span {
  color: #cbd5e1;
}

.server-data form {
  display: grid;
  gap: 12px;
  margin-bottom: 24px;
}

.server-data label {
  display: grid;
  gap: 7px;
  font-weight: 600;
}

.server-data input,
.server-data textarea,
.server-data select {
  box-sizing: border-box;
  width: 100%;
  min-height: 42px;
  padding: 10px;
  background: #0f1a2b;
  color: #e2e8f0;
  border: 1px solid #39516e;
  border-radius: 8px;
}

.server-data textarea {
  min-height: 75px;
  resize: vertical;
}

.server-data article {
  background: #1c3046;
  border: 1px solid #39516e;
  border-radius: 10px;
  padding: 16px;
  margin-top: 12px;
}

.server-data article h3 {
  color: #38bdf8;
  margin-top: 0;
}

.server-data article small {
  color: #94a3b8;
  overflow-wrap: anywhere;
}

.server-data p {
  overflow-wrap: anywhere;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 12px;
}

.server-data button {
  flex: 1;
  min-height: 40px;
  padding: 10px 16px;
  background: #263c56;
  color: #fff;
  border: 1px solid #47617d;
  border-radius: 8px;
  cursor: pointer;
}

.server-data button.primary {
  background: #087ea4;
  border-color: #38bdf8;
}

.server-data button.danger {
  background: #702c37;
  border-color: #ef4444;
}

.server-data button:disabled {
  opacity: 0.5;
  cursor: default;
}

.error,
.success {
  padding: 14px;
  margin-bottom: 14px;
  border-radius: 8px;
}

.error {
  background: #491e28;
  border: 1px solid #ef4444;
  color: #fecaca;
}

.success {
  background: #133e35;
  border: 1px solid #22c55e;
  color: #bbf7d0;
}

.task-info {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}

.status {
  padding: 5px 10px;
  border-radius: 6px;
}

.status.todo {
  background: #334155;
}

.status.in_progress {
  background: #1d4ed8;
}

.status.done {
  background: #166534;
}

@media (max-width: 600px) {
  .statistics div {
    padding: 8px;
  }

  .hero,
  .d1-panel {
    padding: 12px;
  }
}
</style>
