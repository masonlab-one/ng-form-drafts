import { TestBed } from '@angular/core/testing';
import { FormControl, FormGroup } from '@angular/forms';
import { keepDraft, provideFormDrafts } from '@masonlab/ng-form-drafts';
import { controlDraftAccess } from '@masonlab/ng-form-drafts/forms';
import { freshTestBed } from '../../../test/fresh-test-bed';

function open() {
  const form = new FormGroup({ name: new FormControl('Acme'), code: new FormControl({ value: 'A1', disabled: true }) });
  const draft = TestBed.runInInjectionContext(() =>
    keepDraft(controlDraftAccess(form), { key: 'customer', recordId: () => '1' }),
  );
  TestBed.tick();
  return { form, draft };
}

describe('controlDraftAccess', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [provideFormDrafts({ scope: () => 'u' })] });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('keeps the raw value of a reactive form and restores it as a dirty edit', () => {
    const first = open();
    first.form.controls.name.setValue('Acme Ltd');
    TestBed.tick();
    vi.advanceTimersByTime(800);
    expect(JSON.parse(sessionStorage.getItem('form-draft:u:customer:1')!).value).toEqual({
      name: 'Acme Ltd',
      code: 'A1',
    });

    freshTestBed();
    TestBed.configureTestingModule({ providers: [provideFormDrafts({ scope: () => 'u' })] });
    const again = open();
    again.draft.restore();
    expect(again.form.controls.name.value).toBe('Acme Ltd');
    expect(again.form.dirty).toBe(true);
  });
});
