# Site Uly

Page produit d'Uly, en français (`/`) et en anglais (`/en/`). Astro, sans framework JS.

- Lancer : `pnpm dev` (http://localhost:4321)
- Vérifier : `pnpm check` (construit le site, puis teste `dist/`)
- Textes : `src/i18n/fr.ts` et `src/i18n/en.ts`, même structure, toujours modifiés ensemble
- Prix, liens, stores, pages légales : `src/config/site.ts`. Une valeur vide affiche « À compléter »
- Critères d'acceptation et phrases interdites : `docs/SPEC.md`

Ne rien inventer (chiffre, avis, logo client, prix). Rien en production sans l'accord explicite de l'utilisateur.
