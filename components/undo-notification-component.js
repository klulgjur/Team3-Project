import { undoLastChange, undoState } from '../data.js';

export default {
  name: 'undo-notification-component',
  setup() {
    async function undo() {
      undoState.error = '';
      try {
        await undoLastChange();
      } catch (error) {
        undoState.error = error instanceof Error ? error.message : 'Could not undo the last change.';
      }
    }

    return { state: undoState, undo };
  },
  template: /* html */ `
    <div
      v-if="state.available"
      class="undo-notice"
      role="status"
      aria-live="polite">
      <span>{{ state.label }}. Undo is available for 10 seconds.</span>
      <button
        class="app-button app-button-secondary"
        type="button"
        :disabled="state.isUndoing"
        @click="undo">
        Undo
      </button>
      <p v-if="state.error" class="form-error" role="alert">{{ state.error }}</p>
    </div>
  `,
};
