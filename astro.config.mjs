import { defineConfig } from 'astro/config';

// L'adresse finale n'est pas encore décidée : elle se règle avec SITE_URL au moment du build.
// Tant qu'elle est vide, les pages sont en « noindex » (voir src/layouts/Base.astro).
export default defineConfig({
  site: process.env.SITE_URL || 'http://localhost:4321',
  trailingSlash: 'ignore',
  i18n: { defaultLocale: 'fr', locales: ['fr', 'en'], routing: { prefixDefaultLocale: false } },
  build: { inlineStylesheets: 'auto' },
  devToolbar: { enabled: false },
});
