import { defineConfig } from 'vite';

export default defineConfig({
  base: './', // Relative URLs so the build works under /assets/DungeonCrawler/
  server: {
    host: true, // LAN access for phone testing
  },
  preview: {
    host: true,
  },
  test: {
    environment: 'jsdom',
  },
});
