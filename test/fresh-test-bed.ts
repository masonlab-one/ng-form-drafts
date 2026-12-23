import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';

/** Starts a new TestBed, as a page reload would, keeping the zoneless setup from test/setup.ts. */
export function freshTestBed(): void {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
}
