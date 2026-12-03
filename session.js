import { getCurrentUser } from './data.js';

export const session = Vue.reactive({
  user: null,
  isLoading: true,
  error: '',
});

let sessionLoad;
export function loadSession() {
  if (!sessionLoad) {
    sessionLoad = (async () => {
      try {
        session.user = await getCurrentUser();
        session.error = '';
      } catch (error) {
        session.error = error instanceof Error ? error.message : 'Could not load the login session.';
      } finally {
        session.isLoading = false;
      }
    })();
  }
  return sessionLoad;
}
