import {
  discardChangesAndNavigate,
  saveChangesAndNavigate,
  unsavedChangesState,
} from '../unsaved-changes.js';

export default {
  name: 'unsaved-changes-dialog-component',
  setup() {
    return {
      state: unsavedChangesState,
      saveChangesAndNavigate,
      discardChangesAndNavigate,
    };
  },
  template: /* html */ `
    <div v-if="state.isOpen" class="unsaved-changes-backdrop">
      <section
        class="page-card unsaved-changes-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="unsaved-changes-title"
        aria-describedby="unsaved-changes-message">
        <h2 id="unsaved-changes-title">Save Changes?</h2>
        <p id="unsaved-changes-message">Would you like to save your changes before leaving?</p>
        <p v-if="state.error" class="form-error" role="alert">{{ state.error }}</p>
        <div class="form-actions">
          <button
            class="app-button app-button-primary"
            type="button"
            :disabled="state.isSaving"
            @click="saveChangesAndNavigate">
            Yes
          </button>
          <button
            class="app-button app-button-secondary"
            type="button"
            :disabled="state.isSaving"
            @click="discardChangesAndNavigate">
            No
          </button>
        </div>
      </section>
    </div>
  `,
};
