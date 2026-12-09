import { getTrip, undoState, updateTrip } from '../data.js';
import { registerUnsavedChanges } from '../unsaved-changes.js';

export default {
  name: 'trip-edit-page-component',
  setup() {
    const route = VueRouter.useRoute();
    const router = VueRouter.useRouter();
    const state = Vue.reactive({
      trip: null,
      name: '',
      startDate: '',
      endDate: '',
      isLoading: true,
      isSubmitting: false,
      error: '',
      confirmationOpen: false,
      confirmationResolver: null,
    });

    function dateRangeImpact() {
      if (!state.trip) {
        return { days: 0, activities: 0, destinations: 0 };
      }

      const removedDays = state.trip.days.filter((day) =>
        day.date < state.startDate || day.date > state.endDate);
      return {
        days: removedDays.length,
        activities: removedDays.reduce((count, day) => count + day.activities.length, 0),
        destinations: removedDays.filter((day) => day.destination_id).length,
      };
    }

    function dateRangeWarning() {
      const impact = dateRangeImpact();
      const dayLabel = impact.days === 1 ? 'day' : 'days';
      const activityLabel = impact.activities === 1 ? 'activity' : 'activities';
      const destinationLabel = impact.destinations === 1
        ? 'destination assignment'
        : 'destination assignments';
      return `Changing these dates removes ${impact.days} ${dayLabel}, including ${impact.activities} ${activityLabel} and ${impact.destinations} ${destinationLabel}. Continue?`;
    }

    function needsDateRangeWarning() {
      const impact = dateRangeImpact();
      return impact.activities > 0 || impact.destinations > 0;
    }

    function confirmDateRangeChange() {
      const resolve = state.confirmationResolver;
      state.confirmationResolver = null;
      state.confirmationOpen = false;
      resolve?.(true);
    }

    function cancelDateRangeChange() {
      const resolve = state.confirmationResolver;
      state.confirmationResolver = null;
      state.confirmationOpen = false;
      resolve?.(false);
    }

    function waitForDateRangeConfirmation() {
      state.confirmationOpen = true;
      return new Promise((resolve) => {
        state.confirmationResolver = resolve;
      });
    }

    function validateFields() {
      if (!state.name.trim()) {
        state.error = 'Trip name is required.';
        return false;
      }
      if (!state.startDate || !state.endDate) {
        state.error = 'Start and end dates are required.';
        return false;
      }
      if (state.endDate < state.startDate) {
        state.error = 'End date must be on or after the start date.';
        return false;
      }
      return true;
    }

    async function saveTrip() {
      state.error = '';
      if (state.confirmationOpen) {
        return false;
      }
      if (!validateFields()) {
        return false;
      }

      if (needsDateRangeWarning() && !(await waitForDateRangeConfirmation())) {
        return false;
      }

      state.isSubmitting = true;
      try {
        state.trip = await updateTrip(state.trip.id, {
          name: state.name,
          start_date: state.startDate,
          end_date: state.endDate,
        });
        return true;
      } catch (error) {
        state.error = error instanceof Error ? error.message : 'Could not save trip changes.';
        return false;
      } finally {
        state.isSubmitting = false;
      }
    }

    async function submitTrip() {
      if (await saveTrip()) {
        router.push(`/mytrips/${route.params.id}`);
      }
    }

    const unregisterUnsavedChanges = registerUnsavedChanges({
      isDirty: () => Boolean(state.trip && (
        state.name !== state.trip.name
        || state.startDate !== state.trip.start_date
        || state.endDate !== state.trip.end_date
      )),
      save: saveTrip,
      discard: () => {
        if (!state.trip) {
          return;
        }
        state.name = state.trip.name;
        state.startDate = state.trip.start_date;
        state.endDate = state.trip.end_date;
        state.error = '';
      },
    });
    Vue.onUnmounted(unregisterUnsavedChanges);

    Vue.watch(
      () => route.params.id,
      async (id) => {
        state.trip = null;
        state.error = '';
        state.isLoading = true;
        try {
          state.trip = await getTrip(id);
          if (state.trip) {
            state.name = state.trip.name;
            state.startDate = state.trip.start_date;
            state.endDate = state.trip.end_date;
          }
        } catch (error) {
          state.error = error instanceof Error ? error.message : 'Could not load trip.';
        } finally {
          state.isLoading = false;
        }
      },
      { immediate: true },
    );

    async function refreshAfterUndo() {
      const hasUnsavedFormChanges = Boolean(state.trip && (
        state.name !== state.trip.name
        || state.startDate !== state.trip.start_date
        || state.endDate !== state.trip.end_date
      ));
      try {
        const trip = await getTrip(route.params.id);
        state.trip = trip;
        if (trip && !hasUnsavedFormChanges) {
          state.name = trip.name;
          state.startDate = trip.start_date;
          state.endDate = trip.end_date;
        }
      } catch (error) {
        state.error = error instanceof Error ? error.message : 'Could not reload the trip.';
      }
    }

    Vue.watch(() => undoState.revision, refreshAfterUndo);

    return {
      state,
      submitTrip,
      confirmDateRangeChange,
      cancelDateRangeChange,
      dateRangeWarning,
    };
  },
  template: /* html */ `
    <section class="page-card auth-card">
      <router-link :to="'/mytrips/' + $route.params.id" class="trip-back-link">
        Back to itinerary
      </router-link>

      <div v-if="state.isLoading" role="status">Loading trip...</div>
      <p v-else-if="state.error && !state.trip" class="form-error" role="alert">{{ state.error }}</p>
      <p v-else-if="!state.trip" class="trip-empty-state">Trip not found.</p>
      <template v-else>
        <h1>Edit Trip</h1>
        <form class="auth-form" @submit.prevent="submitTrip">
          <label for="edit-trip-name">Trip name</label>
          <input
            id="edit-trip-name"
            v-model="state.name"
            class="app-field"
            type="text"
            required />

          <label for="edit-trip-start-date">Start date</label>
          <input
            id="edit-trip-start-date"
            v-model="state.startDate"
            class="app-field"
            type="date"
            required />

          <label for="edit-trip-end-date">End date</label>
          <input
            id="edit-trip-end-date"
            v-model="state.endDate"
            class="app-field"
            type="date"
            required />

          <p v-if="state.error" class="form-error" role="alert">{{ state.error }}</p>
          <button class="app-button app-button-primary" type="submit" :disabled="state.isSubmitting">
            Save Trip
          </button>
        </form>
      </template>

      <confirmation-dialog-component
        v-if="state.confirmationOpen"
        title="Confirm Date Changes"
        :message="dateRangeWarning()"
        confirm-label="Continue"
        cancel-label="Cancel"
        @confirm="confirmDateRangeChange"
        @cancel="cancelDateRangeChange" />
    </section>
  `,
};
