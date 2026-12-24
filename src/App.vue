<script setup>
import { onMounted, onUnmounted, ref } from 'vue';
import { useAuthStore } from './stores/auth.js';
import AuthPage from './pages/AuthPage.vue';
import SecureWorkspace from './pages/SecureWorkspace.vue';

const auth = useAuthStore();
const error = ref('');
const notice = ref('');

const unauthorized = () => {
  auth.reset();
  notice.value = 'Сесію завершено. Увійдіть повторно.';
};

onMounted(async () => {
  window.addEventListener('taskflow:unauthorized', unauthorized);

  try {
    await auth.restore();
  } catch (e) {
    error.value = e.message;
  }
});

onUnmounted(() => {
  window.removeEventListener('taskflow:unauthorized', unauthorized);
});
</script>

<template>
  <f7-app name="TaskFlow" theme="auto">
    <f7-view main>
      <f7-page>
        <f7-navbar title="TaskFlow" />

        <div class="auth-shell">
          <div v-if="!auth.ready">
            Перевірка сесії...
          </div>

          <div v-else-if="error">
            {{ error }}. Оновіть сторінку.
          </div>

          <div v-else-if="auth.authenticated">
            <SecureWorkspace :key="auth.user.id" />
          </div>

          <div v-else>
            <p v-if="notice">{{ notice }}</p>
            <AuthPage />
          </div>
        </div>
      </f7-page>
    </f7-view>
  </f7-app>
</template>
