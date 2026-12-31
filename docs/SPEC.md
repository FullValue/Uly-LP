# Page produit Uly

## Critères d'acceptation

- [ ] Français et anglais complets, même structure : `pnpm check`
- [ ] Aucune affirmation interdite par la partie 9 du brief : `pnpm check`
- [ ] Ce qui manque est affiché « À compléter » : `pnpm check`
- [ ] Rien n'est chargé depuis un autre site (polices, scripts, images) : `pnpm check`
- [ ] Preloader : Uly éveillé, il suit la jauge puis saute dans le menu : à l'œil
- [ ] Une section = un écran sur ordinateur : à l'œil, 1440×900 et 1280×680
- [ ] Aucune coupure entre sections : une section claire commence et finit en blanc, une section colorée naît du blanc et y retourne (classes `soft` et `tint`)
- [ ] Défilement normal partout ; seul le pied de page monte par-dessus la section précédente (classe `under`)
- [ ] Pied de page : un écran au plus : à l'œil, 1440×900, 1280×680, 390×844
- [ ] Animations réduites si le système le demande : à l'œil

## À compléter avant publication (`src/config/site.ts`)

Prix, essai gratuit, liens de téléchargement Mac et Windows, App Store, Google Play, mentions légales, confidentialité, adresse du site (`SITE_URL`).
