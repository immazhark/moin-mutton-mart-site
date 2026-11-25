import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

export default defineConfig({
  integrations: [react()],
  site: 'https://moinmuttonmart.in',
  // Script/style hashes are generated at build time and emitted as a CSP meta tag.
  security: { csp: { directives: ["default-src 'self'", "img-src 'self' data:", "font-src 'self' data:", "object-src 'none'", "base-uri 'self'", "form-action 'self'"] } },
});
