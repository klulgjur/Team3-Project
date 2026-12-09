export default {
  name: 'confirmation-dialog-component',
  props: {
    title: { type: String, required: true },
    message: { type: String, required: true },
    confirmLabel: { type: String, default: 'Continue' },
    cancelLabel: { type: String, default: 'Cancel' },
    error: { type: String, default: '' },
    isBusy: { type: Boolean, default: false },
  },
  emits: ['confirm', 'cancel'],
  template: /* html */ `
    <div class="confirmation-dialog-backdrop">
      <section
        class="page-card confirmation-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirmation-dialog-title"
        aria-describedby="confirmation-dialog-message">
        <h2 id="confirmation-dialog-title">{{ title }}</h2>
        <p id="confirmation-dialog-message">{{ message }}</p>
        <p v-if="error" class="form-error" role="alert">{{ error }}</p>
        <div class="form-actions confirmation-dialog-actions">
          <button
            class="app-button app-button-primary"
            type="button"
            :disabled="isBusy"
            @click="$emit('confirm')">
            {{ confirmLabel }}
          </button>
          <button
            class="app-button app-button-secondary"
            type="button"
            :disabled="isBusy"
            @click="$emit('cancel')">
            {{ cancelLabel }}
          </button>
        </div>
      </section>
    </div>
  `,
};
