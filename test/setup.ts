import '@angular/compiler';
import { provideZonelessChangeDetection } from '@angular/core';
import { getTestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';

getTestBed().initTestEnvironment(BrowserTestingModule, platformBrowserTesting());

// Angular 21+ is zoneless by default; Angular 20 needs it asked for.
beforeEach(() => {
  getTestBed().configureTestingModule({ providers: [provideZonelessChangeDetection()] });
});
