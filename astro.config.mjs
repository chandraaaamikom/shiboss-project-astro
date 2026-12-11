import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';

export default defineConfig({
  // Production origin for canonical links and Open Graph previews. Override with
  // PUBLIC_SITE_URL when the site moves to a custom domain.
  site: process.env.PUBLIC_SITE_URL ?? 'https://shiboss-project-astro.pages.dev',
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
    // Astro only exposes PUBLIC_-prefixed vars to client code by default.
    // This project names its public Supabase config VITE_*, so opt that prefix in.
    envPrefix: ['PUBLIC_', 'VITE_'],
    server: {
      hmr: process.env.DISABLE_HMR === 'true' ? false : undefined,
      watch: process.env.DISABLE_HMR === 'true' ? null : undefined,
    },
  },
  server: {
    host: '0.0.0.0',
    port: 3000,
  },
});
