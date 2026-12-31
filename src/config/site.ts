// Tout ce qui reste à décider se règle ici. Une valeur vide affiche un emplacement « À compléter » sur la page.
export const site = {
  contact: 'contact@ulycorp.com',
  company: 'Ulycorp',
  companyUrl: 'https://ulycorp.com',
  formicUrl: 'https://formic.ulycorp.com',

  price: '', // ex. « 19 € par mois »
  trial: '', // ex. « 14 jours d'essai »
  macUrl: '', // téléchargement Mac
  windowsUrl: '', // téléchargement Windows
  appStoreUrl: '', // page App Store
  playStoreUrl: '', // page Play Store
  legalUrl: '', // mentions légales
  privacyUrl: '', // politique de confidentialité
  social: [] as { name: string; url: string }[],
};
