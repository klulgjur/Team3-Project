import { getTrips, undoState } from '../data.js';

export default {
  name: 'my-trips-page-component',
  setup() {
    const state = Vue.reactive({
      trips: [],
      filter: 'all',
      dateOrder: 'nearest',
      isLoading: true,
      error: '',
    });

    const tripsBySection = Vue.computed(() => {
      const today = new Date().toISOString().slice(0, 10);
      const upcoming = state.trips.filter((trip) => trip.end_date >= today);
      const past = state.trips.filter((trip) => trip.end_date < today);
      const orderByDate = (trips, isPast) => {
        const nearestFirst = state.dateOrder === 'nearest';
        const multiplier = nearestFirst ? (isPast ? -1 : 1) : (isPast ? 1 : -1);
        const dateField = isPast ? 'end_date' : 'start_date';
        return [...trips].sort((a, b) => a[dateField].localeCompare(b[dateField]) * multiplier);
      };

      return {
        upcoming: state.filter === 'past' ? [] : orderByDate(upcoming, false),
        past: state.filter === 'upcoming' ? [] : orderByDate(past, true),
      };
    });

    async function loadTrips() {
      try {
        state.trips = await getTrips();
      } catch (error) {
        state.error = error instanceof Error ? error.message : 'Could not load trips.';
      } finally {
        state.isLoading = false;
      }
    }

    Vue.onMounted(loadTrips);
    Vue.watch(() => undoState.revision, loadTrips);

    return { state, tripsBySection };
  },
  template: /* html */ `
    <section class="my-trips-page">
      <h1>My Trips</h1>

      <div v-if="state.isLoading" role="status">Loading trips...</div>
      <p v-else-if="state.error" class="form-error" role="alert">{{ state.error }}</p>
      <template v-else>
        <div class="trip-create-action">
          <router-link to="/mytrips/new" class="app-button app-button-primary">Create New Trip</router-link>
        </div>
        <div class="trip-list-controls">
          <div class="trip-list-control">
            <label for="trip-filter">Filter trips</label>
            <select id="trip-filter" v-model="state.filter" class="app-field">
              <option value="all">All trips</option>
              <option value="upcoming">Upcoming trips</option>
              <option value="past">Past trips</option>
            </select>
          </div>
          <div class="trip-list-control">
            <label for="trip-date-order">Sort by date</label>
            <select id="trip-date-order" v-model="state.dateOrder" class="app-field">
              <option value="nearest">Nearest first</option>
              <option value="furthest">Furthest first</option>
            </select>
          </div>
        </div>

        <p v-if="state.trips.length === 0" class="trip-empty-state">No saved trips.</p>
        <template v-else>
          <section v-if="state.filter !== 'past'" class="trip-section">
            <h2>Upcoming Trips</h2>
            <div v-if="tripsBySection.upcoming.length" class="trip-grid">
              <router-link
                v-for="trip in tripsBySection.upcoming"
                :key="trip.id"
                :to="'/mytrips/' + trip.id"
                class="trip-card trip-card-link">
                <h3 class="trip-card-title">{{ trip.name }}</h3>
                <p class="trip-card-dates">{{ trip.start_date }} - {{ trip.end_date }}</p>
              </router-link>
            </div>
            <p v-else class="trip-empty-state">No upcoming trips.</p>
          </section>

          <section v-if="state.filter !== 'upcoming'" class="trip-section">
            <h2>Past Trips</h2>
            <div v-if="tripsBySection.past.length" class="trip-grid">
              <router-link
                v-for="trip in tripsBySection.past"
                :key="trip.id"
                :to="'/mytrips/' + trip.id"
                class="trip-card trip-card-link">
                <h3 class="trip-card-title">{{ trip.name }}</h3>
                <p class="trip-card-dates">{{ trip.start_date }} - {{ trip.end_date }}</p>
              </router-link>
            </div>
            <p v-else class="trip-empty-state">No past trips.</p>
          </section>
        </template>
      </template>
    </section>
  `,
};
