import { createTrip } from '../data.js';
import { registerUnsavedChanges } from '../unsaved-changes.js';

export default {
  name: 'trip-create-page-component',
  setup() {
    const router = VueRouter.useRouter();
    const state = Vue.reactive({
      name: '',
      startDate: '',
      endDate: '',
      fieldErrors: {},
      error: '',
      isSubmitting: false,
    });

    function validateFields() {
      const fieldErrors = {};
      if (!state.name.trim()) {
        fieldErrors.name = 'Trip name is required.';
      }
      if (!state.startDate) {
        fieldErrors.startDate = 'Start date is required.';
      }
      if (!state.endDate) {
        fieldErrors.endDate = 'End date is required.';
      }
      state.fieldErrors = fieldErrors;
      return Object.keys(fieldErrors).length === 0;
    }

    async function saveTrip() {
      state.error = '';
      if (!validateFields()) {
        return false;
      }

      state.isSubmitting = true;

      try {
        await createTrip({
          name: state.name,
          start_date: state.startDate,
          end_date: state.endDate,
        });
      } catch (error) {
        state.error = error instanceof Error ? error.message : 'Could not create trip.';
        return false;
      } finally {
        state.isSubmitting = false;
      }

      state.name = '';
      state.startDate = '';
      state.endDate = '';
      state.fieldErrors = {};
      return true;
    }

    async function submitTrip() {
      if (await saveTrip()) {
        router.push('/mytrips');
      }
    }

    const unregisterUnsavedChanges = registerUnsavedChanges({
      isDirty: () => Boolean(state.name || state.startDate || state.endDate),
      save: saveTrip,
      discard: () => {
        state.name = '';
        state.startDate = '';
        state.endDate = '';
        state.fieldErrors = {};
        state.error = '';
      },
    });
    Vue.onUnmounted(unregisterUnsavedChanges);

    return { state, submitTrip };
  },
  template: /* html */ `
    <section class="page-card auth-card">
      <h1>Create New Trip</h1>
      <form class="auth-form" @submit.prevent="submitTrip">
        <label for="trip-name">Trip name</label>
        <input
          id="trip-name"
          v-model="state.name"
          class="app-field"
          :class="{ 'app-field-error': state.fieldErrors.name }"
          :aria-invalid="Boolean(state.fieldErrors.name)"
          :aria-describedby="state.fieldErrors.name ? 'trip-name-error' : null"
          type="text" />
        <p v-if="state.fieldErrors.name" id="trip-name-error" class="form-error" role="alert">
          {{ state.fieldErrors.name }}
        </p>

        <label for="trip-start-date">Start date</label>
        <input
          id="trip-start-date"
          v-model="state.startDate"
          class="app-field"
          :class="{ 'app-field-error': state.fieldErrors.startDate }"
          :aria-invalid="Boolean(state.fieldErrors.startDate)"
          :aria-describedby="state.fieldErrors.startDate ? 'trip-start-date-error' : null"
          type="date" />
        <p v-if="state.fieldErrors.startDate" id="trip-start-date-error" class="form-error" role="alert">
          {{ state.fieldErrors.startDate }}
        </p>

        <label for="trip-end-date">End date</label>
        <input
          id="trip-end-date"
          v-model="state.endDate"
          class="app-field"
          :class="{ 'app-field-error': state.fieldErrors.endDate }"
          :aria-invalid="Boolean(state.fieldErrors.endDate)"
          :aria-describedby="state.fieldErrors.endDate ? 'trip-end-date-error' : null"
          type="date" />
        <p v-if="state.fieldErrors.endDate" id="trip-end-date-error" class="form-error" role="alert">
          {{ state.fieldErrors.endDate }}
        </p>

        <p v-if="state.error" class="form-error" role="alert">{{ state.error }}</p>

        <button class="app-button app-button-primary" type="submit" :disabled="state.isSubmitting">
          Save Trip
        </button>
      </form>
    </section>
  `,
};
