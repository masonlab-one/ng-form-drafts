import { TestBed } from '@angular/core/testing';
import type { ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { firstValueFrom, isObservable, of } from 'rxjs';
import {
  confirmLeavingUnsaved,
  provideUnsavedChangesConfirm,
  type HoldsUnsavedChanges,
} from '@masonlab/ng-form-drafts/router';

const page = (unsaved: boolean): HoldsUnsavedChanges => ({ hasUnsavedChanges: () => unsaved });
const at = (url: string): RouterStateSnapshot => ({ url }) as RouterStateSnapshot;
const route = {} as ActivatedRouteSnapshot;

function leave(component: HoldsUnsavedChanges, from: string, to: string): unknown {
  return TestBed.runInInjectionContext(() => confirmLeavingUnsaved(component, route, at(from), at(to)));
}

describe('confirmLeavingUnsaved', () => {
  it('lets a page without unsaved changes go', () => {
    const confirm = vi.spyOn(window, 'confirm');
    expect(leave(page(false), '/a', '/b')).toBe(true);
    expect(confirm).not.toHaveBeenCalled();
  });

  it('does not ask when only the query or fragment changes', () => {
    const confirm = vi.spyOn(window, 'confirm');
    expect(leave(page(true), '/customers/1?tab=a', '/customers/1?tab=b#notes')).toBe(true);
    expect(confirm).not.toHaveBeenCalled();
  });

  it("asks with the browser's dialog by default", () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    expect(leave(page(true), '/customers/1', '/customers')).toBe(false);
  });

  it('asks with the application confirm when one is provided', async () => {
    TestBed.configureTestingModule({ providers: [provideUnsavedChangesConfirm(() => of(true))] });
    const result = leave(page(true), '/customers/1', '/customers');
    expect(isObservable(result)).toBe(true);
    expect(isObservable(result) && (await firstValueFrom(result))).toBe(true);
  });
});
