import {
  deleteDestination,
  getTrip,
  undoState,
  updateDestination,
} from '../data.js';
import { registerUnsavedChanges } from '../unsaved-changes.js';

export default {
  name: 'destination-edit-page-component',
  setup() {
    const route = VueRouter.useRoute();
    const router = VueRouter.useRouter();
    const state = Vue.reactive({
      trip: null,
      destination: null,
      startDate: '',
      endDate: '',
      isLoading: true,
      isSubmitting: false,
      error: '',
      confirmationOpen: false,
      confirmationError: '',
    });

    async function saveDestination() {
      state.error = '';
      if (!state.startDate || !state.endDate) {
        state.error = 'Start and end dates are required.';
        return false;
      }
      if (state.endDate < state.startDate) {
        state.error = 'Destination end date must be on or after its start date.';
        return false;
      }
      if (
        state.startDate < state.trip.start_date
        || state.endDate > state.trip.end_date
      ) {
        state.error = 'Destination dates must fall within the trip dates.';
        return false;
      }

      state.isSubmitting = true;
      try {
        state.destination = await updateDestination(
          state.trip.id,
          state.destination.id,
          {
            start_date: state.startDate,
            end_date: state.endDate,
          },
        );
        return true;
      } catch (error) {
        state.error = error instanceof Error ? error.message : 'Could not save destination changes.';
        return false;
      } finally {
        state.isSubmitting = false;
      }
    }

    async function submitDestination() {
      if (await saveDestination()) {
        router.push(`/mytrips/${route.params.id}`);
      }
    }

    async function confirmDeleteDestination() {
      if (state.isSubmitting || !state.destination) {
        return;
      }

      state.confirmationError = '';
      state.isSubmitting = true;
      try {
        await deleteDestination(state.trip.id, state.destination.id);
        state.confirmationOpen = false;
        state.startDate = state.destination.start_date;
        state.endDate = state.destination.end_date;
        router.push(`/mytrips/${route.params.id}`);
      } catch (error) {
        state.confirmationError = error instanceof Error
          ? error.message
          : 'Could not remove destination.';
      } finally {
        state.isSubmitting = false;
      }
    }

    function cancelDeleteDestination() {
      state.confirmationOpen = false;
      state.confirmationError = '';
    }

    const unregisterUnsavedChanges = registerUnsavedChanges({
      isDirty: () => Boolean(state.destination && (
        state.startDate !== state.destination.start_date
        || state.endDate !== state.destination.end_date
      )),
      save: saveDestination,
      discard: () => {
        if (!state.destination) {
          return;
        }
        state.startDate = state.destination.start_date;
        state.endDate = state.destination.end_date;
        state.error = '';
      },
    });
    Vue.onUnmounted(unregisterUnsavedChanges);

    Vue.watch(
      () => [route.params.id, route.params.destinationId],
      async ([tripId, destinationId]) => {
        state.trip = null;
        state.destination = null;
        state.error = '';
        state.isLoading = true;
        try {
          state.trip = await getTrip(tripId);
          state.destination = state.trip?.destinations.find((item) =>
            item.id === destinationId) || null;
          if (!state.destination) {
            state.error = 'Destination not found.';
            return;
          }
          state.startDate = state.destination.start_date;
          state.endDate = state.destination.end_date;
        } catch (error) {
          state.error = error instanceof Error ? error.message : 'Could not load destination.';
        } finally {
          state.isLoading = false;
        }
      },
      { immediate: true },
    );

    async function refreshAfterUndo() {
      const hasUnsavedFormChanges = Boolean(state.destination && (
        state.startDate !== state.destination.start_date
        || state.endDate !== state.destination.end_date
      ));
      try {
        state.trip = await getTrip(route.params.id);
        state.destination = state.trip?.destinations.find((item) =>
          item.id === route.params.destinationId) || null;
        if (state.destination && !hasUnsavedFormChanges) {
          state.startDate = state.destination.start_date;
          state.endDate = state.destination.end_date;
        }
      } catch (error) {
        state.error = error instanceof Error ? error.message : 'Could not reload the destination.';
      }
    }

    Vue.watch(() => undoState.revision, refreshAfterUndo);

    return {
      state,
      submitDestination,
      confirmDeleteDestination,
      cancelDeleteDestination,
    };
  },
  template: /* html */ `
    <section class="page-card auth-card">
      <router-link :to="'/mytrips/' + $route.params.id" class="trip-back-link">
        Back to itinerary
      </router-link>

      <div v-if="state.isLoading" role="status">Loading destination...</div>
      <p v-else-if="state.error && !state.destination" class="form-error" role="alert">
        {{ state.error }}
      </p>
      <p v-else-if="!state.destination" class="trip-empty-state">Destination not found.</p>
      <template v-else>
        <h1>Edit Destination</h1>
        <p>{{ state.destination.name }}</p>
        <form class="auth-form" @submit.prevent="submitDestination">
          <label for="destination-start-date">Start date</label>
          <input
            id="destination-start-date"
            v-model="state.startDate"
            class="app-field"
            type="date"
            :min="state.trip.start_date"
            :max="state.trip.end_date"
            required />

          <label for="destination-end-date">End date</label>
          <input
            id="destination-end-date"
            v-model="state.endDate"
            class="app-field"
            type="date"
            :min="state.trip.start_date"
            :max="state.trip.end_date"
            required />

          <p v-if="state.error" class="form-error" role="alert">{{ state.error }}</p>
          <div class="form-actions">
            <button class="app-button app-button-primary" type="submit" :disabled="state.isSubmitting">
              Save Dates
            </button>
            <button
              class="app-button app-button-secondary"
              type="button"
              :disabled="state.isSubmitting"
              @click="state.confirmationOpen = true">
              Remove Destination
            </button>
          </div>
        </form>
      </template>

      <confirmation-dialog-component
        v-if="state.confirmationOpen"
        title="Remove Destination?"
        :message="'Remove ' + (state.destination?.name || 'this destination') + ' from this trip?'"
        confirm-label="Remove Destination"
        cancel-label="Cancel"
        :error="state.confirmationError"
        :is-busy="state.isSubmitting"
        @confirm="confirmDeleteDestination"
        @cancel="cancelDeleteDestination" />
    </section>
  `,
};
