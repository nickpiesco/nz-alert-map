import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [sveltekit()],
  optimizeDeps: {
    exclude: ['svelte-maplibre-gl']
  },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node'
  }
});
