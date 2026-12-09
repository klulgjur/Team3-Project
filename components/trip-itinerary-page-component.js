import {
  createActivity,
  deleteActivity,
  getTrip,
  undoState,
  updateActivity,
  withUndoBatch,
} from '../data.js';
import { registerUnsavedChanges } from '../unsaved-changes.js';

export default {
  name: 'trip-itinerary-page-component',
  setup() {
    const route = VueRouter.useRoute();
    const state = Vue.reactive({
      trip: null,
      isLoading: true,
      error: '',
      activityDayId: '',
      activityTitle: '',
      activityError: '',
      activityErrorDayId: '',
      isSavingActivity: false,
      isSavingOrder: false,
      draggedActivity: null,
      confirmation: null,
      confirmationError: '',
      isConfirming: false,
    });

    function formatDayLabel(day, index) {
      const [year, month, dayOfMonth] = day.date.split('-').map(Number);
      const date = new Date(Date.UTC(year, month - 1, dayOfMonth));
      const weekday = date.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
      const monthName = date.toLocaleDateString('en-US', { month: 'long', timeZone: 'UTC' });
      const dayRemainder = dayOfMonth % 100;
      const suffix = dayRemainder >= 11 && dayRemainder <= 13
        ? 'th'
        : ({ 1: 'st', 2: 'nd', 3: 'rd' }[dayOfMonth % 10] || 'th');

      return `Day ${index + 1}: ${weekday}, ${monthName} ${dayOfMonth}${suffix}`;
    }

    function destinationForDay(day) {
      return state.trip?.destinations.find((destination) => destination.id === day.destination_id) || null;
    }

    function toggleActivityForm(day) {
      state.activityDayId = state.activityDayId === day.id ? '' : day.id;
      state.activityTitle = '';
      state.activityError = '';
      state.activityErrorDayId = '';
    }

    function cancelActivityForm() {
      state.activityDayId = '';
      state.activityTitle = '';
      state.activityError = '';
      state.activityErrorDayId = '';
    }

    async function saveActivity(day) {
      state.activityError = '';
      state.activityErrorDayId = day.id;
      state.isSavingActivity = true;

      try {
        const activity = await createActivity(state.trip.id, day.id, {
          title: state.activityTitle,
          order_index: day.activities.length,
        });
        day.activities.push(activity);
        cancelActivityForm();
        return true;
      } catch (error) {
        state.activityError = error instanceof Error ? error.message : 'Could not save activity.';
        return false;
      } finally {
        state.isSavingActivity = false;
      }
    }

    function isFirstDestinationDay(day, index) {
      return state.trip.days.findIndex((item) =>
        item.destination_id === day.destination_id) === index;
    }

    function requestDeleteActivity(day, activity) {
      state.confirmationError = '';
      state.confirmation = {
        title: 'Remove Activity?',
        message: `Remove "${activity.title}" from this day?`,
        confirmLabel: 'Remove Activity',
        action: async () => {
          await deleteActivity(state.trip.id, day.id, activity.id);
          day.activities = day.activities.filter((item) => item.id !== activity.id);
          day.activities.forEach((item, index) => {
            item.order_index = index;
          });
        },
      };
    }

    async function confirmAction() {
      if (!state.confirmation || state.isConfirming) {
        return;
      }

      state.confirmationError = '';
      state.isConfirming = true;
      try {
        await state.confirmation.action();
        state.confirmation = null;
      } catch (error) {
        state.confirmationError = error instanceof Error
          ? error.message
          : 'Could not save this change.';
      } finally {
        state.isConfirming = false;
      }
    }

    function cancelConfirmation() {
      state.confirmation = null;
      state.confirmationError = '';
    }

    function startActivityDrag(event, day, activity) {
      state.draggedActivity = { dayId: day.id, activityId: activity.id };
      if (event.dataTransfer) {
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', activity.id);
      }
    }

    function endActivityDrag() {
      state.draggedActivity = null;
    }

    async function reorderActivities(day, startIndex, targetIndex) {
      if (
        startIndex < 0
        || targetIndex < 0
        || startIndex >= day.activities.length
        || targetIndex >= day.activities.length
        || startIndex === targetIndex
        || state.isSavingOrder
      ) {
        return;
      }

      const reordered = [...day.activities];
      const [activity] = reordered.splice(startIndex, 1);
      reordered.splice(targetIndex, 0, activity);
      day.activities.splice(0, day.activities.length, ...reordered);
      state.activityError = '';
      state.activityErrorDayId = day.id;
      state.isSavingOrder = true;

      try {
        await withUndoBatch('Activity order updated', ['activities'], async () => {
          for (let index = 0; index < reordered.length; index += 1) {
            if (reordered[index].order_index !== index) {
              const updatedActivity = await updateActivity(
                state.trip.id,
                day.id,
                reordered[index].id,
                { order_index: index },
              );
              reordered[index].order_index = updatedActivity.order_index;
            }
          }
        });
      } catch (error) {
        state.activityError = error instanceof Error
          ? error.message
          : 'Could not save activity order.';
        try {
          state.trip = await getTrip(route.params.id);
        } catch (loadError) {
          state.error = loadError instanceof Error
            ? loadError.message
            : 'Could not reload the itinerary.';
        }
      } finally {
        state.isSavingOrder = false;
      }
    }

    async function refreshAfterUndo() {
      state.isLoading = true;
      state.error = '';
      try {
        state.trip = await getTrip(route.params.id);
      } catch (error) {
        state.error = error instanceof Error ? error.message : 'Could not reload the itinerary.';
      } finally {
        state.isLoading = false;
      }
    }

    function dropActivity(event, day, targetActivity) {
      event.preventDefault();
      const dragged = state.draggedActivity;
      state.draggedActivity = null;
      if (!dragged || dragged.dayId !== day.id) {
        return;
      }

      const startIndex = day.activities.findIndex((item) => item.id === dragged.activityId);
      const targetIndex = day.activities.findIndex((item) => item.id === targetActivity.id);
      reorderActivities(day, startIndex, targetIndex);
    }

    const unregisterUnsavedChanges = registerUnsavedChanges({
      isDirty: () => Boolean(state.activityDayId && state.activityTitle.trim()),
      save: () => {
        const day = state.trip?.days.find((item) => item.id === state.activityDayId);
        return day ? saveActivity(day) : false;
      },
      discard: cancelActivityForm,
    });
    Vue.onUnmounted(unregisterUnsavedChanges);

    Vue.watch(() => undoState.revision, refreshAfterUndo);

    Vue.watch(
      () => route.params.id,
      async (id) => {
        state.trip = null;
        state.error = '';
        state.isLoading = true;

        try {
          state.trip = await getTrip(id);
        } catch (error) {
          state.error = error instanceof Error ? error.message : 'Could not load trip.';
        } finally {
          state.isLoading = false;
        }
      },
      { immediate: true },
    );

    return {
      state,
      formatDayLabel,
      destinationForDay,
      toggleActivityForm,
      cancelActivityForm,
      saveActivity,
      isFirstDestinationDay,
      requestDeleteActivity,
      confirmAction,
      cancelConfirmation,
      startActivityDrag,
      endActivityDrag,
      dropActivity,
    };
  },
  template: /* html */ `
    <section class="trip-detail-page">
      <router-link to="/mytrips" class="trip-back-link">Back to My Trips</router-link>

      <div v-if="state.isLoading" role="status">Loading trip...</div>
      <p v-else-if="state.error" class="form-error" role="alert">{{ state.error }}</p>
      <p v-else-if="!state.trip" class="trip-empty-state">Trip not found.</p>
      <template v-else>
        <h1>{{ state.trip.name }}</h1>
        <p class="trip-card-dates">{{ state.trip.start_date }} - {{ state.trip.end_date }}</p>
        <p v-if="state.error" class="form-error" role="alert">{{ state.error }}</p>

        <section class="trip-itinerary">
          <div class="trip-itinerary-header">
            <h2>Itinerary</h2>
            <div class="trip-itinerary-header-actions">
              <router-link
                :to="'/mytrips/' + state.trip.id + '/edit'"
                class="app-button app-button-secondary">
                Edit Trip
              </router-link>
              <router-link
                :to="'/mytrips/' + state.trip.id + '/destination/new'"
                class="app-button app-button-primary">
                Add Destination
              </router-link>
            </div>
          </div>
          <div class="trip-day-list">
            <article v-for="(day, index) in state.trip.days" :key="day.id" class="trip-day-card">
              <h3 class="trip-day-title">{{ formatDayLabel(day, index) }}</h3>
              <p v-if="destinationForDay(day)" class="trip-day-destination">
                <span>{{ destinationForDay(day).name }}</span>
                <router-link
                  v-if="isFirstDestinationDay(day, index)"
                  :to="'/mytrips/' + state.trip.id + '/destination/' + destinationForDay(day).id + '/edit'"
                  class="trip-icon-button trip-destination-edit"
                  :aria-label="'Edit destination dates for ' + destinationForDay(day).name"
                  :title="'Edit destination dates for ' + destinationForDay(day).name">
                  <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24">
                    <path
                      d="M4 16.5V20h3.5L19 8.5 15.5 5 4 16.5Z"
                      fill="none"
                      stroke="currentColor"
                      stroke-linejoin="round"
                      stroke-width="1.8" />
                    <path d="m13.5 7 3.5 3.5" fill="none" stroke="currentColor" stroke-width="1.8" />
                  </svg>
                </router-link>
              </p>
              <ul v-if="day.activities.length" class="trip-day-activities">
                <li
                  v-for="activity in day.activities"
                  :key="activity.id"
                  class="trip-activity-item"
                  :class="{ 'trip-activity-dragging': state.draggedActivity?.activityId === activity.id }"
                  :draggable="!state.isSavingOrder"
                  @dragstart="startActivityDrag($event, day, activity)"
                  @dragover.prevent
                  @drop="dropActivity($event, day, activity)"
                  @dragend="endActivityDrag">
                  <span>{{ activity.title }}</span>
                  <button
                    class="trip-icon-button trip-activity-remove"
                    type="button"
                    :aria-label="'Remove activity ' + activity.title"
                    :title="'Remove activity ' + activity.title"
                    @click="requestDeleteActivity(day, activity)">
                    <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24">
                      <path
                        d="m6 6 12 12M18 6 6 18"
                        fill="none"
                        stroke="currentColor"
                        stroke-linecap="round"
                        stroke-width="2" />
                    </svg>
                  </button>
                </li>
              </ul>
              <p v-if="day.activities.length > 1" class="trip-activity-help">
                Drag activities to reorder within this day.
              </p>
              <p
                v-if="state.activityError && state.activityErrorDayId === day.id && !state.activityDayId"
                class="form-error"
                role="alert">
                {{ state.activityError }}
              </p>
              <form
                v-if="state.activityDayId === day.id"
                class="auth-form trip-activity-form"
                @submit.prevent="saveActivity(day)">
                <label :for="'activity-title-' + day.id">Activity name</label>
                <input
                  :id="'activity-title-' + day.id"
                  v-model="state.activityTitle"
                  class="app-field"
                  type="text"
                  required />
                <p v-if="state.activityError" class="form-error" role="alert">
                  {{ state.activityError }}
                </p>
                <button
                  class="app-button app-button-primary"
                  type="submit"
                  :disabled="state.isSavingActivity">
                  Save Activity
                </button>
                <button
                  class="app-button app-button-secondary"
                  type="button"
                  @click="cancelActivityForm">
                  Cancel
                </button>
              </form>
              <button
                class="app-button app-button-secondary trip-add-activity"
                type="button"
                :aria-expanded="state.activityDayId === day.id"
                @click="toggleActivityForm(day)">
                <span aria-hidden="true">+</span> Add Activity
              </button>
            </article>
          </div>
        </section>
      </template>

      <confirmation-dialog-component
        v-if="state.confirmation"
        :title="state.confirmation.title"
        :message="state.confirmation.message"
        :confirm-label="state.confirmation.confirmLabel"
        cancel-label="Cancel"
        :error="state.confirmationError"
        :is-busy="state.isConfirming"
        @confirm="confirmAction"
        @cancel="cancelConfirmation" />
    </section>
  `,
};
