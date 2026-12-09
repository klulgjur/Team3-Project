export const unsavedChangesState = Vue.reactive({
  isOpen: false,
  isSaving: false,
  error: '',
});

let activeUnsavedChanges = null;
let resolveNavigation = null;

export function registerUnsavedChanges(changeHandler) {
  activeUnsavedChanges = changeHandler;
  return () => {
    if (activeUnsavedChanges === changeHandler) {
      activeUnsavedChanges = null;
    }
  };
}

export function confirmUnsavedNavigation() {
  if (!activeUnsavedChanges || !activeUnsavedChanges.isDirty()) {
    return true;
  }
  if (unsavedChangesState.isOpen) {
    return false;
  }

  return new Promise((resolve) => {
    resolveNavigation = resolve;
    unsavedChangesState.error = '';
    unsavedChangesState.isOpen = true;
  });
}

function finishNavigation(shouldNavigate) {
  const resolve = resolveNavigation;
  resolveNavigation = null;
  unsavedChangesState.isOpen = false;
  unsavedChangesState.error = '';
  resolve?.(shouldNavigate);
}

export async function saveChangesAndNavigate() {
  if (!activeUnsavedChanges || unsavedChangesState.isSaving) {
    return;
  }

  unsavedChangesState.isSaving = true;
  unsavedChangesState.error = '';
  try {
    finishNavigation(await activeUnsavedChanges.save());
  } catch (error) {
    unsavedChangesState.error = error instanceof Error
      ? error.message
      : 'Could not save changes.';
  } finally {
    unsavedChangesState.isSaving = false;
  }
}

export function discardChangesAndNavigate() {
  activeUnsavedChanges?.discard();
  finishNavigation(true);
}
