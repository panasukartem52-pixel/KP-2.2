import { defineStore } from 'pinia';
import { api, session } from '../services/secureApi.js';

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null,
    ready: false,
  }),

  getters: {
    authenticated: state => !!state.user,
  },

  actions: {
    async register(email, password) {
      const result = await api(
        '/auth/register', 'POST', { email, password }
      );
      session.set(result.token);
      this.user = result.user;
    },

    async login(email, password) {
      const result = await api(
        '/auth/login', 'POST', { email, password }
      );
      session.set(result.token);
      this.user = result.user;
    },

    async restore() {
      try {
        if (session.get()) {
          this.user = await api('/auth/me');
        }
      } catch (error) {
        if (error.status === 401) {
          this.reset();
        } else {
          throw error;
        }
      } finally {
        this.ready = true;
      }
    },

    async logout() {
      try {
        await api('/auth/logout', 'POST');
      } finally {
        this.reset();
      }
    },

    reset() {
      session.clear();
      this.user = null;
    },
  },
});
