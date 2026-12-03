// data.js — the simulated backend.
//
// Every read and write in the app goes through this file.
// - One function per API endpoint the app uses.
// - Sample data comes from data/<entity>.json, using the app's field names
//   exactly as designed.
// - Changes are saved in the browser (localStorage), so they survive a reload.
//
// When you add a real backend, replace the body of each function with a call
// to it. Nothing else in the app should need to change.

// Change this to your app's name. GitHub Pages sites from the same account
// share browser storage, so each app needs its own prefix.
const APP_ID = 'trip-planner';
const CURRENT_USER_KEY = `${APP_ID}:current-user`;

// Read an entity's rows: saved changes first, otherwise the sample JSON file.
async function loadEntity(entity) {
  const saved = localStorage.getItem(`${APP_ID}:${entity}`);
  if (saved !== null) {
    return JSON.parse(saved);
  }

  const response = await fetch(`data/${entity}.json`);
  if (!response.ok) {
    throw new Error(`Could not load data/${entity}.json`);
  }
  return response.json();
}

// Save an entity's rows to the browser.
function saveEntity(entity, rows) {
  localStorage.setItem(`${APP_ID}:${entity}`, JSON.stringify(rows));
}

function requiredString(fields, field) {
  const value = fields?.[field];
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`${field} is required.`);
  }
  return value;
}

function requiredInteger(fields, field) {
  const value = fields?.[field];
  if (!Number.isInteger(value)) {
    throw new Error(`${field} is required.`);
  }
  return value;
}

async function requireCurrentUser() {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error('You must be logged in.');
  }
  return user;
}

async function getCurrentUserTrip(id) {
  const user = await requireCurrentUser();
  const trips = await loadEntity('trips');
  return trips.find((trip) => trip.id === id && trip.user_id === user.id) || null;
}

// GET /v1/items
export async function getItems() {
  return loadEntity('items');
}

// GET /v1/items/{id} — returns null when not found (404).
export async function getItem(id) {
  const items = await loadEntity('items');
  return items.find((item) => item.id === id) || null;
}

// POST /v1/items — an example of saving a change.
// Throws an Error when required fields are missing (400).
export async function createItem(fields) {
  if (!fields.name) {
    throw new Error('Name is required.');
  }
  const items = await loadEntity('items');
  const item = { id: crypto.randomUUID(), ...fields };
  items.push(item);
  saveEntity('items', items);
  return item;
}

// GET /v1/trips — upcoming trips first, followed by past trips.
export async function getTrips() {
  const user = await requireCurrentUser();
  const trips = (await loadEntity('trips'))
    .filter((trip) => trip.user_id === user.id);
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = trips
    .filter((trip) => trip.end_date >= today)
    .sort((a, b) => a.start_date.localeCompare(b.start_date));
  const past = trips
    .filter((trip) => trip.end_date < today)
    .sort((a, b) => b.start_date.localeCompare(a.start_date));

  return [...upcoming, ...past].map(({ id, name, start_date, end_date }) => ({
    id,
    name,
    start_date,
    end_date,
  }));
}

// POST /v1/trips
export async function createTrip(fields) {
  const name = requiredString(fields, 'name');
  const start_date = requiredString(fields, 'start_date');
  const end_date = requiredString(fields, 'end_date');
  const user = await requireCurrentUser();

  const [trips, days] = await Promise.all([
    loadEntity('trips'),
    loadEntity('days'),
  ]);
  const trip = {
    id: crypto.randomUUID(),
    user_id: user.id,
    name,
    start_date,
    end_date,
  };
  trips.push(trip);

  const firstDay = new Date(`${start_date}T00:00:00Z`);
  const lastDay = new Date(`${end_date}T00:00:00Z`);
  let orderIndex = 0;
  for (
    let currentDay = firstDay;
    currentDay <= lastDay;
    currentDay.setUTCDate(currentDay.getUTCDate() + 1)
  ) {
    days.push({
      id: crypto.randomUUID(),
      trip_id: trip.id,
      destination_id: null,
      date: currentDay.toISOString().slice(0, 10),
      order_index: orderIndex,
      notes: null,
    });
    orderIndex += 1;
  }

  saveEntity('trips', trips);
  saveEntity('days', days);
  return trip;
}

// GET /v1/trips/{id} — returns null when not found (404).
export async function getTrip(id) {
  const trip = await getCurrentUserTrip(id);
  if (!trip) {
    return null;
  }

  const [destinations, days, activities] = await Promise.all([
    loadEntity('destinations'),
    loadEntity('days'),
    loadEntity('activities'),
  ]);
  const tripDestinations = destinations
    .filter((destination) => destination.trip_id === trip.id);
  const tripDays = days
    .filter((day) => day.trip_id === trip.id)
    .sort((a, b) => a.order_index - b.order_index)
    .map((day) => ({
      ...day,
      activities: activities
        .filter((activity) => activity.day_id === day.id)
        .sort((a, b) => a.order_index - b.order_index),
    }));

  return { ...trip, destinations: tripDestinations, days: tripDays };
}

// POST /v1/trips/{id}/destinations
export async function createDestination(tripId, fields) {
  const trip = await getCurrentUserTrip(tripId);
  if (!trip) {
    throw new Error('Trip not found.');
  }

  const name = requiredString(fields, 'name');
  const start_date = requiredString(fields, 'start_date');
  const end_date = requiredString(fields, 'end_date');
  const isOutsideTrip = (date) => date < trip.start_date || date > trip.end_date;
  if (isOutsideTrip(start_date) || isOutsideTrip(end_date)) {
    throw new Error('Destination dates must fall within the trip dates.');
  }

  const [destinations, days] = await Promise.all([
    loadEntity('destinations'),
    loadEntity('days'),
  ]);
  const destination = {
    id: crypto.randomUUID(),
    trip_id: tripId,
    name,
    start_date,
    end_date,
  };
  destinations.push(destination);
  const updatedDays = days.map((day) => (
    day.trip_id === tripId && day.date >= start_date && day.date <= end_date
      ? { ...day, destination_id: destination.id }
      : day
  ));
  saveEntity('destinations', destinations);
  saveEntity('days', updatedDays);
  return destination;
}

// POST /v1/trips/{id}/days
export async function createDay(tripId, fields) {
  if (!(await getCurrentUserTrip(tripId))) {
    throw new Error('Trip not found.');
  }

  const date = requiredString(fields, 'date');
  const order_index = requiredInteger(fields, 'order_index');
  const destination_id = fields?.destination_id ?? null;
  if (destination_id !== null) {
    const destinations = await loadEntity('destinations');
    if (!destinations.some((destination) =>
      destination.id === destination_id && destination.trip_id === tripId)) {
      throw new Error('destination_id was not found for this trip.');
    }
  }

  const days = await loadEntity('days');
  const day = {
    id: crypto.randomUUID(),
    trip_id: tripId,
    destination_id,
    date,
    order_index,
    notes: fields?.notes ?? null,
  };
  days.push(day);
  saveEntity('days', days);
  return day;
}

// POST /v1/trips/{id}/days/{day_id}/activities
export async function createActivity(tripId, dayId, fields) {
  if (!(await getCurrentUserTrip(tripId))) {
    throw new Error('Trip not found.');
  }

  const days = await loadEntity('days');
  if (!days.some((day) => day.id === dayId && day.trip_id === tripId)) {
    throw new Error('Day not found.');
  }

  const title = requiredString(fields, 'title');
  const order_index = requiredInteger(fields, 'order_index');
  const activities = await loadEntity('activities');
  const activity = {
    id: crypto.randomUUID(),
    day_id: dayId,
    title,
    order_index,
  };
  activities.push(activity);
  saveEntity('activities', activities);
  return activity;
}

// POST /v1/users — creates an account and logs it in.
export async function createUser(fields) {
  const email = requiredString(fields, 'email');
  const users = await loadEntity('users');
  if (users.some((user) => user.email === email)) {
    throw new Error('An account already exists for this email.');
  }

  const user = { id: crypto.randomUUID(), email };
  users.push(user);
  saveEntity('users', users);
  localStorage.setItem(CURRENT_USER_KEY, user.id);
  return { user };
}

// POST /v1/login — returns null when the email is not recognized (404).
export async function logIn(fields) {
  const email = requiredString(fields, 'email');
  const users = await loadEntity('users');
  const user = users.find((row) => row.email === email) || null;
  if (!user) {
    return null;
  }

  localStorage.setItem(CURRENT_USER_KEY, user.id);
  return { user };
}

// POST /v1/logout
export function logOut() {
  localStorage.removeItem(CURRENT_USER_KEY);
}

// GET /v1/me — returns null when no user is logged in (401).
export async function getCurrentUser() {
  const userId = localStorage.getItem(CURRENT_USER_KEY);
  if (!userId) {
    return null;
  }

  const users = await loadEntity('users');
  return users.find((user) => user.id === userId) || null;
}

// Clear all saved changes and go back to the sample data.
export function resetData() {
  Object.keys(localStorage)
    .filter((key) => key.startsWith(`${APP_ID}:`))
    .forEach((key) => localStorage.removeItem(key));
}
