import { defineConfig } from 'vitest/config';

// Node environment only -- the logic under test is pure functions in
// src/utils/*.js, so no jsdom / React Testing Library dependency is added.
export default defineConfig({
  test: {
    environment: 'node',
  },
});
