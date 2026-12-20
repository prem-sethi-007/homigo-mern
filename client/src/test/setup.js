import { afterEach, beforeEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';

beforeEach(() => {
  localStorage.clear();
  window.scrollTo = vi.fn(); // jsdom has no scrolling
});
afterEach(cleanup);
