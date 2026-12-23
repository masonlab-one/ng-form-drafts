import { EnvironmentInjector, createEnvironmentInjector, runInInjectionContext, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { warnBeforeUnload } from '@masonlab/ng-form-drafts';

function unload(): Event {
  const event = new Event('beforeunload', { cancelable: true });
  window.dispatchEvent(event);
  return event;
}

describe('warnBeforeUnload', () => {
  it('asks the browser to confirm only while there are changes, and stops with its injector', () => {
    const changes = signal(false);
    const injector = createEnvironmentInjector([], TestBed.inject(EnvironmentInjector));
    runInInjectionContext(injector, () => {
      warnBeforeUnload(() => changes());
    });
    expect(unload().defaultPrevented).toBe(false);
    changes.set(true);
    expect(unload().defaultPrevented).toBe(true);
    injector.destroy();
    expect(unload().defaultPrevented).toBe(false);
  });
});
