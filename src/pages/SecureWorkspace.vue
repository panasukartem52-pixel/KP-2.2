<script setup>
import { ref, onMounted } from 'vue';
import { useAuthStore } from '../stores/auth.js';
import { api } from '../services/secureApi.js';

const auth = useAuthStore();

const kind = ref('tasks');
const rows = ref([]);
const projects = ref([]);
const editing = ref(null);
const title = ref('');
const description = ref('');
const status = ref('todo');
const priority = ref('medium');
const projectId = ref(null);
const busy = ref(false);
const error = ref('');

function reset() {
  editing.value = null;
  title.value = '';
  description.value = '';
  status.value = 'todo';
  priority.value = 'medium';
  projectId.value = null;
}

async function run(action) {
  if (busy.value) return;

  busy.value = true;
  error.value = '';

  try {
    await action();
  } catch (e) {
    error.value = e.message;
  } finally {
    busy.value = false;
  }
}

async function load() {
  const [records, projectList] = await Promise.all([
    api('/' + kind.value),
    api('/projects'),
  ]);

  rows.value = records;
  projects.value = projectList;
}

function edit(row) {
  editing.value = row.id;
  title.value = row.title ?? row.name;
  description.value = row.description ?? '';
  status.value = row.status ?? 'todo';
  priority.value = row.priority ?? 'medium';
  projectId.value = row.project_id ?? null;
}

function save() {
  return run(async () => {
    const data = kind.value === 'projects'
      ? {
          name: title.value,
          description: description.value,
        }
      : {
          title: title.value,
          description: description.value,
          status: status.value,
          priority: priority.value,
          project_id: projectId.value,
        };

    const base = '/' + kind.value;
    const path = editing.value === null
      ? base : base + '/' + editing.value;

    await api(
      path,
      editing.value === null ? 'POST' : 'PUT',
      data
    );

    reset();
    await load();
  });
}

function remove(id) {
  return run(async () => {
    await api('/' + kind.value + '/' + id, 'DELETE');
    reset();
    await load();
  });
}

function changeSection() {
  rows.value = [];
  reset();
  run(load);
}

onMounted(() => run(load));
</script>

<template>
  <div class="workspace">
    <section class="secure-panel">
      <h1>Особистий кабінет</h1>
      <p>Користувач: {{ auth.user.email }}</p>

      <f7-button
        fill
        :disabled="busy"
        @click="run(() => auth.logout())"
      >
        Вийти
      </f7-button>
    </section>

    <section class="secure-panel">
      <label>Розділ</label>
      <select v-model="kind" :disabled="busy" @change="changeSection">
        <option value="tasks">Завдання</option>
        <option value="projects">Проєкти</option>
      </select>

      <h2>{{ editing === null ? 'Створення' : 'Редагування' }}</h2>

      <form @submit.prevent="save">
        <fieldset :disabled="busy">
          <label>Назва</label>
          <input
            v-model="title"
            required
            :maxlength="kind === 'projects' ? 100 : 150"
          />

          <label>Опис</label>
          <textarea v-model="description" maxlength="2000"></textarea>

          <template v-if="kind === 'tasks'">
            <label>Статус</label>
            <select v-model="status">
              <option value="todo">Заплановано</option>
              <option value="in_progress">У роботі</option>
              <option value="done">Виконано</option>
            </select>

            <label>Пріоритет</label>
            <select v-model="priority">
              <option value="low">Низький</option>
              <option value="medium">Середній</option>
              <option value="high">Високий</option>
            </select>

            <label>Проєкт</label>
            <select v-model="projectId">
              <option :value="null">Без проєкту</option>
              <option v-for="p in projects" :key="p.id" :value="p.id">
                {{ p.name }}
              </option>
            </select>
          </template>

          <button class="button button-fill" type="submit">
            {{ editing === null ? 'Створити' : 'Зберегти' }}
          </button>

          <button class="button" type="button" @click="reset">
            Скасувати
          </button>
        </fieldset>
      </form>

      <p v-if="error" class="error" role="alert">{{ error }}</p>
    </section>

    <section class="secure-panel">
      <h2>{{ kind === 'tasks' ? 'Мої завдання' : 'Мої проєкти' }}</h2>

      <p v-if="busy">Завантаження...</p>
      <p v-else-if="!rows.length">Немає записів</p>

      <div v-for="row in rows" :key="row.id" class="record">
        <strong>{{ row.title ?? row.name }}</strong>
        <p v-if="row.description">{{ row.description }}</p>

        <div v-if="kind === 'tasks'">
          Статус: {{ row.status }} | Пріоритет: {{ row.priority }}
        </div>

        <div class="actions">
          <f7-button :disabled="busy" @click="edit(row)">
            Редагувати
          </f7-button>

          <f7-button color="red" :disabled="busy" @click="remove(row.id)">
            Видалити
          </f7-button>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.workspace {
  max-width: 800px;
  margin: 20px auto;
  padding: 0 15px;
}
.secure-panel {
  padding: 20px;
  margin-bottom: 18px;
  border-radius: 14px;
  background: var(--f7-card-bg-color, white);
  box-shadow: 0 4px 18px #00000010;
}
fieldset {
  border: 0;
  padding: 0;
  margin: 0;
}
label {
  display: block;
  font-weight: 600;
}
input, textarea, select {
  box-sizing: border-box;
  width: 100%;
  padding: 10px;
  margin: 7px 0 15px;
  border: 1px solid #94a3b8;
  border-radius: 8px;
}
.record {
  padding: 15px;
  margin: 10px 0;
  border: 1px solid #94a3b8;
  border-radius: 10px;
}
.actions {
  display: flex;
  gap: 10px;
  margin-top: 10px;
}
.error {
  color: #dc2626;
}
</style>


