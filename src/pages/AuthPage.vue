<script setup>
import { ref } from 'vue';
import { useAuthStore } from '../stores/auth.js';

const auth = useAuthStore();
const mode = ref('login');
const email = ref('');
const password = ref('');
const busy = ref(false);
const error = ref('');

async function submit() {
  busy.value = true;
  error.value = '';

  try {
    if (mode.value === 'register') {
      await auth.register(email.value, password.value);
    } else {
      await auth.login(email.value, password.value);
    }
  } catch (e) {
    error.value = e.message;
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <div class="auth-card">
    <h1>TaskFlow</h1>
    <p>Особистий менеджер завдань</p>

    <h2>
      {{ mode === 'login' ? 'Вхід' : 'Реєстрація' }}
    </h2>

    <form @submit.prevent="submit">
      <label>Електронна пошта</label>
      <input
        v-model="email"
        type="email"
        placeholder="example@email.com"
        autocomplete="email"
        required
        :disabled="busy"
      />

      <label>Пароль</label>
      <input
        v-model="password"
        type="password"
        minlength="12"
        :autocomplete="mode === 'login' ? 'current-password' : 'new-password'"
        placeholder="Мінімум 12 символів"
        required
        :disabled="busy"
      />

      <p v-if="error" class="error" role="alert">{{ error }}</p>

      <button class="button button-fill" :disabled="busy">
        {{ busy ? 'Зачекайте...' :
          mode === 'login' ? 'Увійти' : 'Зареєструватися' }}
      </button>
    </form>

    <button
      class="button"
      :disabled="busy"
      @click="mode = mode === 'login' ? 'register' : 'login'; error = ''"
    >
      {{ mode === 'login' ? 'Створити акаунт' : 'Вже є акаунт? Увійти' }}
    </button>
  </div>
</template>

<style scoped>
.auth-card {
  max-width: 420px;
  margin: 40px auto;
  padding: 28px;
  background: var(--f7-card-bg-color, white);
  border-radius: 18px;
  box-shadow: 0 8px 30px #00000012;
}
h1 {
  color: #2563eb;
  margin: 0;
}
label {
  display: block;
  font-weight: 600;
  margin-top: 15px;
}
input {
  box-sizing: border-box;
  width: 100%;
  padding: 12px;
  margin: 8px 0 16px;
  border: 1px solid #94a3b8;
  border-radius: 8px;
}
button {
  margin-top: 12px;
}
.error {
  color: #dc2626;
}
</style>
