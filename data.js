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
const UNDO_DURATION_MS = 10_000;

export const undoState = Vue.reactive({
  available: false,
  expiresAt: 0,
  isUndoing: false,
  label: '',
  error: '',
  revision: 0,
});

let undoSnapshot = null;
let undoTimer = null;
let activeUndoBatch = null;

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

function saveEntitiesAtomically(entities) {
  const previousValues = entities.map(([entity]) => {
    const key = `${APP_ID}:${entity}`;
    return { key, value: localStorage.getItem(key) };
  });

  try {
    entities.forEach(([entity, rows]) => saveEntity(entity, rows));
  } catch (saveError) {
    let rollbackError = null;
    for (const { key, value } of previousValues.reverse()) {
      try {
        if (value === null) {
          localStorage.removeItem(key);
        } else {
          localStorage.setItem(key, value);
        }
      } catch (error) {
        rollbackError ||= error;
      }
    }

    if (rollbackError) {
      const saveMessage = saveError instanceof Error ? saveError.message : 'Unknown save error.';
      const rollbackMessage = rollbackError instanceof Error
        ? rollbackError.message
        : 'Unknown rollback error.';
      throw new Error(
        `Could not save changes (${saveMessage}); restoring previous data also failed (${rollbackMessage}).`,
      );
    }
    throw saveError;
  }
}

function captureStorageValues(entities) {
  return Object.fromEntries([...new Set(entities)].map((entity) => {
    const key = `${APP_ID}:${entity}`;
    return [key, localStorage.getItem(key)];
  }));
}

function snapshotsDiffer(previousValues, currentValues) {
  return Object.keys(previousValues)
    .some((key) => previousValues[key] !== currentValues[key]);
}

function clearUndo() {
  clearTimeout(undoTimer);
  undoTimer = null;
  undoSnapshot = null;
  undoState.available = false;
  undoState.expiresAt = 0;
  undoState.label = '';
  undoState.error = '';
}

function expireUndo() {
  const remaining = undoState.expiresAt - Date.now();
  if (remaining > 0) {
    undoTimer = setTimeout(expireUndo, remaining);
    return;
  }
  clearUndo();
}

function registerUndo(label, previousValues, currentValues) {
  if (!snapshotsDiffer(previousValues, currentValues)) {
    return;
  }

  clearTimeout(undoTimer);
  undoSnapshot = { previousValues, currentValues };
  undoState.available = true;
  undoState.expiresAt = Date.now() + UNDO_DURATION_MS;
  undoState.label = label;
  undoState.error = '';
  undoTimer = setTimeout(expireUndo, UNDO_DURATION_MS);
}

async function withUndo(label, entities, action) {
  if (
    activeUndoBatch
    && entities.every((entity) => activeUndoBatch.entities.includes(entity))
  ) {
    return action();
  }
  if (activeUndoBatch) {
    throw new Error('Another change is still being saved.');
  }

  const previousValues = captureStorageValues(entities);
  try {
    return await action();
  } finally {
    registerUndo(label, previousValues, captureStorageValues(entities));
  }
}

export async function withUndoBatch(label, entities, action) {
  if (activeUndoBatch) {
    throw new Error('Another change is still being saved.');
  }

  const batch = {
    entities: [...new Set(entities)],
    previousValues: captureStorageValues(entities),
  };
  activeUndoBatch = batch;
  try {
    return await action();
  } finally {
    activeUndoBatch = null;
    registerUndo(label, batch.previousValues, captureStorageValues(batch.entities));
  }
}

function restoreStorageValues(values) {
  for (const [key, value] of Object.entries(values)) {
    if (value === null) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, value);
    }
  }
}

export async function undoLastChange() {
  if (undoState.isUndoing) {
    throw new Error('Undo is already in progress.');
  }
  if (!undoSnapshot || !undoState.available || Date.now() >= undoState.expiresAt) {
    clearUndo();
    throw new Error('Undo is no longer available.');
  }

  undoState.isUndoing = true;
  const snapshot = undoSnapshot;
  try {
    try {
      restoreStorageValues(snapshot.previousValues);
    } catch (restoreError) {
      try {
        restoreStorageValues(snapshot.currentValues);
      } catch (rollbackError) {
        const restoreMessage = restoreError instanceof Error
          ? restoreError.message
          : 'Unknown restore error.';
        const rollbackMessage = rollbackError instanceof Error
          ? rollbackError.message
          : 'Unknown rollback error.';
        throw new Error(
          `Could not undo the last change (${restoreMessage}); restoring the current data also failed (${rollbackMessage}).`,
        );
      }
      throw new Error(
        `Could not undo the last change: ${
          restoreError instanceof Error ? restoreError.message : 'Unknown restore error.'
        }`,
      );
    }

    clearUndo();
    undoState.revision += 1;
  } finally {
    undoState.isUndoing = false;
  }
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
async function createTripWithoutUndo(fields) {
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

  const tripsStorageKey = `${APP_ID}:trips`;
  const savedTrips = localStorage.getItem(tripsStorageKey);
  saveEntity('trips', trips);
  try {
    saveEntity('days', days);
  } catch (saveError) {
    try {
      if (savedTrips === null) {
        localStorage.removeItem(tripsStorageKey);
      } else {
        localStorage.setItem(tripsStorageKey, savedTrips);
      }
    } catch (rollbackError) {
      const saveMessage = saveError instanceof Error ? saveError.message : 'Unknown save error.';
      const rollbackMessage = rollbackError instanceof Error
        ? rollbackError.message
        : 'Unknown rollback error.';
      throw new Error(
        `Could not save the trip (${saveMessage}); restoring saved trips also failed (${rollbackMessage}).`,
      );
    }
    throw saveError;
  }
  return trip;
}

// PATCH /v1/trips/{id}
async function updateTripWithoutUndo(tripId, fields) {
  const trip = await getCurrentUserTrip(tripId);
  if (!trip) {
    throw new Error('Trip not found.');
  }

  const name = fields?.name === undefined ? trip.name : requiredString(fields, 'name');
  const start_date = fields?.start_date === undefined
    ? trip.start_date
    : requiredString(fields, 'start_date');
  const end_date = fields?.end_date === undefined
    ? trip.end_date
    : requiredString(fields, 'end_date');
  if (end_date < start_date) {
    throw new Error('End date must be on or after the start date.');
  }

  const [trips, destinations, days, activities] = await Promise.all([
    loadEntity('trips'),
    loadEntity('destinations'),
    loadEntity('days'),
    loadEntity('activities'),
  ]);
  const updatedTrip = { ...trip, name, start_date, end_date };
  const updatedTrips = trips.map((row) => (row.id === tripId ? updatedTrip : row));

  const updatedTripDestinations = [];
  const updatedDestinations = [];
  for (const destination of destinations) {
    if (destination.trip_id !== tripId) {
      updatedDestinations.push(destination);
      continue;
    }
    if (destination.end_date < start_date || destination.start_date > end_date) {
      continue;
    }

    const updatedDestination = {
      ...destination,
      start_date: destination.start_date < start_date ? start_date : destination.start_date,
      end_date: destination.end_date > end_date ? end_date : destination.end_date,
    };
    updatedTripDestinations.push(updatedDestination);
    updatedDestinations.push(updatedDestination);
  }

  const tripDays = days.filter((day) => day.trip_id === tripId);
  const daysByDate = new Map(tripDays.map((day) => [day.date, day]));
  const updatedTripDays = [];
  const firstDay = new Date(`${start_date}T00:00:00Z`);
  const lastDay = new Date(`${end_date}T00:00:00Z`);
  let orderIndex = 0;
  for (
    let currentDay = firstDay;
    currentDay <= lastDay;
    currentDay.setUTCDate(currentDay.getUTCDate() + 1)
  ) {
    const date = currentDay.toISOString().slice(0, 10);
    let destinationId = null;
    for (const destination of updatedTripDestinations) {
      if (destination.start_date <= date && destination.end_date >= date) {
        destinationId = destination.id;
      }
    }

    const existingDay = daysByDate.get(date);
    updatedTripDays.push({
      ...(existingDay || {
        id: crypto.randomUUID(),
        trip_id: tripId,
        notes: null,
      }),
      destination_id: destinationId,
      date,
      order_index: orderIndex,
    });
    orderIndex += 1;
  }

  const removedDayIds = new Set(
    tripDays
      .filter((day) => day.date < start_date || day.date > end_date)
      .map((day) => day.id),
  );
  const updatedDays = [
    ...days.filter((day) => day.trip_id !== tripId),
    ...updatedTripDays,
  ];
  const updatedActivities = activities.filter((activity) => !removedDayIds.has(activity.day_id));

  saveEntitiesAtomically([
    ['trips', updatedTrips],
    ['destinations', updatedDestinations],
    ['days', updatedDays],
    ['activities', updatedActivities],
  ]);
  return updatedTrip;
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
async function createDestinationWithoutUndo(tripId, fields) {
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

// PATCH /v1/trips/{id}/destinations/{destination_id}
async function updateDestinationWithoutUndo(tripId, destinationId, fields) {
  const trip = await getCurrentUserTrip(tripId);
  if (!trip) {
    throw new Error('Trip not found.');
  }

  const [destinations, days] = await Promise.all([
    loadEntity('destinations'),
    loadEntity('days'),
  ]);
  const destinationIndex = destinations.findIndex((destination) =>
    destination.id === destinationId && destination.trip_id === tripId);
  if (destinationIndex === -1) {
    throw new Error('Destination not found.');
  }

  const destination = destinations[destinationIndex];
  const name = fields?.name === undefined ? destination.name : requiredString(fields, 'name');
  const start_date = fields?.start_date === undefined
    ? destination.start_date
    : requiredString(fields, 'start_date');
  const end_date = fields?.end_date === undefined
    ? destination.end_date
    : requiredString(fields, 'end_date');
  if (end_date < start_date) {
    throw new Error('Destination end date must be on or after its start date.');
  }
  if (start_date < trip.start_date || end_date > trip.end_date) {
    throw new Error('Destination dates must fall within the trip dates.');
  }

  const updatedDestination = { ...destination, name, start_date, end_date };
  const updatedDestinations = [...destinations];
  updatedDestinations[destinationIndex] = updatedDestination;
  const updatedDays = days.map((day) => {
    if (day.trip_id !== tripId) {
      return day;
    }
    if (day.date >= start_date && day.date <= end_date) {
      return { ...day, destination_id: destinationId };
    }
    if (day.destination_id === destinationId) {
      return { ...day, destination_id: null };
    }
    return day;
  });

  saveEntitiesAtomically([
    ['destinations', updatedDestinations],
    ['days', updatedDays],
  ]);
  return updatedDestination;
}

// DELETE /v1/trips/{id}/destinations/{destination_id}
async function deleteDestinationWithoutUndo(tripId, destinationId) {
  if (!(await getCurrentUserTrip(tripId))) {
    throw new Error('Trip not found.');
  }

  const [destinations, days] = await Promise.all([
    loadEntity('destinations'),
    loadEntity('days'),
  ]);
  if (!destinations.some((destination) =>
    destination.id === destinationId && destination.trip_id === tripId)) {
    throw new Error('Destination not found.');
  }

  saveEntitiesAtomically([
    ['destinations', destinations.filter((destination) => destination.id !== destinationId)],
    ['days', days.map((day) => (
      day.trip_id === tripId && day.destination_id === destinationId
        ? { ...day, destination_id: null }
        : day
    ))],
  ]);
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
async function createActivityWithoutUndo(tripId, dayId, fields) {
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

// PATCH /v1/trips/{id}/days/{day_id}/activities/{activity_id}
async function updateActivityWithoutUndo(tripId, dayId, activityId, fields) {
  if (!(await getCurrentUserTrip(tripId))) {
    throw new Error('Trip not found.');
  }

  const days = await loadEntity('days');
  if (!days.some((day) => day.id === dayId && day.trip_id === tripId)) {
    throw new Error('Day not found.');
  }

  const activities = await loadEntity('activities');
  const activityIndex = activities.findIndex((activity) =>
    activity.id === activityId && activity.day_id === dayId);
  if (activityIndex === -1) {
    throw new Error('Activity not found.');
  }

  const updatedActivity = { ...activities[activityIndex] };
  if (Object.prototype.hasOwnProperty.call(fields || {}, 'title')) {
    updatedActivity.title = requiredString(fields, 'title');
  }
  if (Object.prototype.hasOwnProperty.call(fields || {}, 'order_index')) {
    updatedActivity.order_index = requiredInteger(fields, 'order_index');
  }
  activities[activityIndex] = updatedActivity;
  saveEntity('activities', activities);
  return updatedActivity;
}

// DELETE /v1/trips/{id}/days/{day_id}/activities/{activity_id}
async function deleteActivityWithoutUndo(tripId, dayId, activityId) {
  if (!(await getCurrentUserTrip(tripId))) {
    throw new Error('Trip not found.');
  }

  const days = await loadEntity('days');
  if (!days.some((day) => day.id === dayId && day.trip_id === tripId)) {
    throw new Error('Day not found.');
  }

  const activities = await loadEntity('activities');
  if (!activities.some((activity) =>
    activity.id === activityId && activity.day_id === dayId)) {
    throw new Error('Activity not found.');
  }

  const remainingActivities = activities
    .filter((activity) => activity.id !== activityId)
    .filter((activity) => activity.day_id === dayId)
    .sort((a, b) => a.order_index - b.order_index)
    .map((activity, orderIndex) => ({ ...activity, order_index: orderIndex }));
  const updatedActivities = [
    ...activities.filter((activity) => activity.day_id !== dayId),
    ...remainingActivities,
  ];
  saveEntity('activities', updatedActivities);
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
  clearUndo();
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
  clearUndo();
  Object.keys(localStorage)
    .filter((key) => key.startsWith(`${APP_ID}:`))
    .forEach((key) => localStorage.removeItem(key));
}

export async function createTrip(fields) {
  return withUndo('Trip created', ['trips', 'days'], () => createTripWithoutUndo(fields));
}

export async function updateTrip(tripId, fields) {
  return withUndo(
    'Trip updated',
    ['trips', 'destinations', 'days', 'activities'],
    () => updateTripWithoutUndo(tripId, fields),
  );
}

export async function createDestination(tripId, fields) {
  return withUndo(
    'Destination added',
    ['destinations', 'days'],
    () => createDestinationWithoutUndo(tripId, fields),
  );
}

export async function updateDestination(tripId, destinationId, fields) {
  return withUndo(
    'Destination updated',
    ['destinations', 'days'],
    () => updateDestinationWithoutUndo(tripId, destinationId, fields),
  );
}

export async function deleteDestination(tripId, destinationId) {
  return withUndo(
    'Destination removed',
    ['destinations', 'days'],
    () => deleteDestinationWithoutUndo(tripId, destinationId),
  );
}

export async function createActivity(tripId, dayId, fields) {
  return withUndo(
    'Activity added',
    ['activities'],
    () => createActivityWithoutUndo(tripId, dayId, fields),
  );
}

export async function updateActivity(tripId, dayId, activityId, fields) {
  return withUndo(
    'Activity updated',
    ['activities'],
    () => updateActivityWithoutUndo(tripId, dayId, activityId, fields),
  );
}

export async function deleteActivity(tripId, dayId, activityId) {
  return withUndo(
    'Activity removed',
    ['activities'],
    () => deleteActivityWithoutUndo(tripId, dayId, activityId),
  );
}
