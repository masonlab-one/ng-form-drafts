import { DOCUMENT, DestroyRef, inject } from '@angular/core';

/**
 * Asks the browser to confirm before the tab is closed or reloaded while `hasChanges` returns true. The browser shows
 * its own message. Call it in an injection context; the listener goes away with the component.
 */
export function warnBeforeUnload(hasChanges: () => boolean): void {
  const view = inject(DOCUMENT).defaultView;
  if (!view) {
    return;
  }
  const listener = (event: BeforeUnloadEvent): void => {
    if (hasChanges()) {
      event.preventDefault();
    }
  };
  view.addEventListener('beforeunload', listener);
  inject(DestroyRef).onDestroy(() => {
    view.removeEventListener('beforeunload', listener);
  });
}
