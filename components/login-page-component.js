import { createUser, logIn } from '../data.js';
import { session } from '../session.js';

export default {
  name: 'login-page-component',
  setup() {
    const state = Vue.reactive({
      email: '',
      createEmail: '',
      error: '',
      message: '',
      accountNotFound: false,
      showCreateAccountForm: false,
      completed: false,
      isSubmitting: false,
    });

    Vue.watch(
      () => session.user,
      (user) => {
        if (user && !state.completed) {
          state.completed = true;
          state.message = 'You are logged in.';
        }
      },
      { immediate: true },
    );

    async function submitEmail() {
      state.error = '';
      state.message = '';
      state.accountNotFound = false;
      state.isSubmitting = true;

      try {
        const result = await logIn({ email: state.email });
        if (!result) {
          state.accountNotFound = true;
          return;
        }
        session.user = result.user;
        session.error = '';
        state.email = '';
        state.completed = true;
        state.message = 'You are logged in.';
      } catch (error) {
        state.error = error instanceof Error ? error.message : 'Could not log in.';
      } finally {
        state.isSubmitting = false;
      }
    }

    function showCreateAccount() {
      state.error = '';
      state.message = '';
      state.accountNotFound = false;
      state.createEmail = '';
      state.showCreateAccountForm = true;
    }

    async function createAccount() {
      state.error = '';
      state.message = '';
      state.isSubmitting = true;

      try {
        const result = await createUser({ email: state.createEmail });
        session.user = result.user;
        session.error = '';
        state.completed = true;
        state.message = 'Your account has been created and you are logged in.';
      } catch (error) {
        state.error = error instanceof Error ? error.message : 'Could not create your account.';
      } finally {
        state.isSubmitting = false;
      }
    }

    function tryAnotherEmail() {
      state.email = '';
      state.error = '';
      state.message = '';
      state.accountNotFound = false;
      state.showCreateAccountForm = false;
    }

    return { state, submitEmail, showCreateAccount, createAccount, tryAnotherEmail };
  },
  template: /* html */ `
    <section class="page-card auth-card">
      <template v-if="state.completed">
        <h1>Successfully Logged In</h1>
        <p class="form-message" role="status">{{ state.message }}</p>
      </template>
      <template v-else>
        <h1>{{ state.showCreateAccountForm ? 'Create Account' : 'Log In' }}</h1>
        <p>Enter your email to log in or create an account. This is a simulated login; no password is used.</p>

        <form v-if="!state.showCreateAccountForm" class="auth-form" @submit.prevent="submitEmail">
          <label for="login-email">Email address</label>
          <input
            id="login-email"
            v-model="state.email"
            class="app-field"
            type="email"
            autocomplete="email"
            required
            :disabled="state.isSubmitting" />
          <button class="app-button app-button-primary" type="submit" :disabled="state.isSubmitting">
            Continue
          </button>
        </form>

        <form v-else class="auth-form" @submit.prevent="createAccount">
          <label for="create-email">Email address</label>
          <input
            id="create-email"
            v-model="state.createEmail"
            class="app-field"
            type="email"
            autocomplete="email"
            required
            :disabled="state.isSubmitting" />
          <button class="app-button app-button-primary" type="submit" :disabled="state.isSubmitting">
            Create Account
          </button>
        </form>

        <p v-if="state.error" class="form-error" role="alert">{{ state.error }}</p>

        <div v-if="state.accountNotFound" class="account-not-found" role="alert">
          <p>No account was found for that email. Try another email or create a new account.</p>
          <div class="form-actions">
            <button class="app-button app-button-secondary" type="button" @click="tryAnotherEmail">
              Try Another Email
            </button>
            <button class="app-button app-button-primary" type="button" @click="showCreateAccount" :disabled="state.isSubmitting">
              Create Account
            </button>
          </div>
        </div>
      </template>
    </section>
  `,
};
