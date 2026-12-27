import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// Date logic depends on local time, so tests run in a zone with DST changes.
process.env.TZ ??= 'Europe/Warsaw';

export default defineConfig({
  plugins: [react()],
  test: { include: ['src/**/*.test.ts'] },
});
