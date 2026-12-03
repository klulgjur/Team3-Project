import { getTrip } from '../data.js';

export default {
  name: 'trip-itinerary-page-component',
  setup() {
    const route = VueRouter.useRoute();
    const state = Vue.reactive({
      trip: null,
      isLoading: true,
      error: '',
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

    return { state, formatDayLabel, destinationForDay };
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

        <section class="trip-itinerary">
          <div class="trip-itinerary-header">
            <h2>Itinerary</h2>
            <router-link
              :to="'/mytrips/' + state.trip.id + '/destination/new'"
              class="app-button app-button-primary">
              Add Destination
            </router-link>
          </div>
          <div class="trip-day-list">
            <article v-for="(day, index) in state.trip.days" :key="day.id" class="trip-day-card">
              <h3 class="trip-day-title">{{ formatDayLabel(day, index) }}</h3>
              <p v-if="destinationForDay(day)" class="trip-day-destination">
                {{ destinationForDay(day).name }}
              </p>
              <ul v-if="day.activities.length" class="trip-day-activities">
                <li v-for="activity in day.activities" :key="activity.id">{{ activity.title }}</li>
              </ul>
            </article>
          </div>
        </section>
      </template>
    </section>
  `,
};
