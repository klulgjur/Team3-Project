import { createDestination } from '../data.js';
import { registerUnsavedChanges } from '../unsaved-changes.js';

export default {
  name: 'destination-create-page-component',
  setup() {
    const route = VueRouter.useRoute();
    const router = VueRouter.useRouter();
    const state = Vue.reactive({
      name: '',
      startDate: '',
      endDate: '',
      error: '',
      isSubmitting: false,
    });

    async function saveDestination() {
      state.error = '';
      state.isSubmitting = true;

      try {
        await createDestination(route.params.id, {
          name: state.name,
          start_date: state.startDate,
          end_date: state.endDate,
        });
      } catch (error) {
        state.error = error instanceof Error ? error.message : 'Could not save destination.';
        return false;
      } finally {
        state.isSubmitting = false;
      }

      state.name = '';
      state.startDate = '';
      state.endDate = '';
      return true;
    }

    async function submitDestination() {
      if (!(await saveDestination())) {
        return;
      }
      router.push(`/mytrips/${route.params.id}`);
    }

    const unregisterUnsavedChanges = registerUnsavedChanges({
      isDirty: () => Boolean(state.name || state.startDate || state.endDate),
      save: saveDestination,
      discard: () => {
        state.name = '';
        state.startDate = '';
        state.endDate = '';
        state.error = '';
      },
    });
    Vue.onUnmounted(unregisterUnsavedChanges);

    return { state, submitDestination };
  },
  template: /* html */ `
    <section class="page-card auth-card">
      <router-link
        :to="'/mytrips/' + $route.params.id"
        class="trip-back-link">
        Back to itinerary
      </router-link>
      <h1>Add Destination</h1>
      <form class="auth-form" @submit.prevent="submitDestination">
        <label for="destination-name">Destination name</label>
        <input
          id="destination-name"
          v-model="state.name"
          class="app-field"
          type="text"
          required />

        <label for="destination-start-date">Start date</label>
        <input
          id="destination-start-date"
          v-model="state.startDate"
          class="app-field"
          type="date"
          required />

        <label for="destination-end-date">End date</label>
        <input
          id="destination-end-date"
          v-model="state.endDate"
          class="app-field"
          type="date"
          required />

        <p v-if="state.error" class="form-error" role="alert">{{ state.error }}</p>

        <button class="app-button app-button-primary" type="submit" :disabled="state.isSubmitting">
          Save Destination
        </button>
      </form>
    </section>
  `,
};