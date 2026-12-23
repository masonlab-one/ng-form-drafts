import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { form } from '@angular/forms/signals';
import { keepDraft, keepFormDraft, provideFormDrafts } from '@masonlab/ng-form-drafts';

describe('keepDraft with Signal Forms', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [provideFormDrafts({ scope: () => 'u' })] });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("keeps the form's model and uses the form's own dirty state", () => {
    const { model, customer, draft } = TestBed.runInInjectionContext(() => {
      const model = signal({ name: 'Acme', notes: '' });
      const customer = form(model);
      const draft = keepDraft(model, { key: 'customer', recordId: () => '7', dirty: () => customer().dirty() });
      return { model, customer, draft };
    });
    TestBed.tick();
    customer.notes().value.set('call back');
    customer.notes().markAsDirty();
    TestBed.tick();
    vi.advanceTimersByTime(800);
    expect(JSON.parse(sessionStorage.getItem('form-draft:u:customer:7')!).value).toEqual(model());
    expect(draft.offered()).toBeNull();
  });

  it('keepFormDraft keeps the form and restores a draft as a dirty edit', () => {
    sessionStorage.setItem(
      'form-draft:u:customer:7',
      JSON.stringify({ at: Date.now(), value: { name: 'Acme', notes: 'kept' } }),
    );
    const { model, customer, draft } = TestBed.runInInjectionContext(() => {
      const model = signal({ name: 'Acme', notes: '' });
      const customer = form(model);
      const draft = keepFormDraft(customer, { key: 'customer', recordId: () => '7' });
      return { model, customer, draft };
    });
    TestBed.tick();
    expect(draft.offered()?.value.notes).toBe('kept');
    draft.restore();
    expect(model().notes).toBe('kept');
    expect(customer().dirty()).toBe(true);
  });
});
