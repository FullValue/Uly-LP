// Vérifie le site construit (dist/). Lancer : pnpm check
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const pages = { fr: readFileSync('dist/index.html', 'utf8'), en: readFileSync('dist/en/index.html', 'utf8') };
const text = (h) => h.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#39;|’/g, "'").replace(/\u2060/g, '').replace(/[\s\u00a0]+/g, ' ');
const count = (h, re) => (h.match(re) || []).length;

// Partie 9 du brief : ce que la page ne doit jamais affirmer.
const FORBIDDEN = {
  fr: [/moins cher/i, /plus rapide/i, /meilleure? que/i, /sans erreur/i, /garanti/i, /100 ?% ?vérifié/i, /ne quittent jamais/i, /même (l')?ordinateur éteint/i, /notre propre modèle/i, /partenaire officiel/i, /en un clic/i, /révolution/i, /témoignage/i],
  en: [/cheaper/i, /faster/i, /better than/i, /error-free/i, /guarantee/i, /100 ?% verified/i, /never leaves? your/i, /even when (the|your) computer is off/i, /our own (ai )?model/i, /official partner/i, /one[- ]click/i, /revolution/i, /testimonial/i],
};

for (const [lang, html] of Object.entries(pages)) {
  test(`${lang} : aucune affirmation interdite`, () => {
    const t = text(html);
    for (const re of FORBIDDEN[lang]) assert.ok(!re.test(t), `${re} : « ${t.match(re)?.[0]} »`);
  });
  test(`${lang} : langue, titre, description et versions liées`, () => {
    assert.match(html, new RegExp(`<html lang="${lang}"`));
    const title = html.match(/<title>(.*?)<\/title>/)[1], desc = html.match(/name="description" content="(.*?)"/)[1];
    assert.ok(title.length <= 65, `titre : ${title.length} caractères`);
    assert.ok(desc.length >= 70 && desc.length <= 165, `description : ${desc.length} caractères`);
    for (const l of ['fr', 'en', 'x-default']) assert.ok(html.includes(`hreflang="${l}"`), l);
    assert.equal(count(html, /<h1[ >]/g), 1);
  });
  test(`${lang} : chaque ancre mène quelque part`, () => {
    const ids = new Set([...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
    for (const [, h] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.has(h), `#${h}`);
  });
  test(`${lang} : images décrites, rien chargé depuis un autre site`, () => {
    for (const [img] of html.matchAll(/<img [^>]*>/g)) assert.match(img, /\balt(=|[ >])/, img);
    assert.deepEqual([...html.matchAll(/(?:src|srcset)="(https?:[^"]+)"/g)].map((m) => m[1]), []);
    for (const [, s] of html.matchAll(/(?:src|href)="(\/(?:_astro|fonts)\/[^" ]+)"/g)) assert.ok(existsSync(`dist${s}`), s);
    assert.ok(existsSync(`dist/og-${lang}.png`), 'image de partage');
  });
  test(`${lang} : données structurées valides`, () => {
    const j = JSON.parse(html.match(/application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    const faq = j['@graph'].find((g) => g['@type'] === 'FAQPage');
    assert.ok(faq.mainEntity.length >= 6);
    assert.ok(!JSON.stringify(j).includes('"offers"'), 'pas de prix inventé');
  });
}

test('le français et l’anglais ont exactement la même structure', () => {
  for (const tag of ['section', 'h2', 'h3', 'li', 'details', 'tr', 'button', 'a', 'canvas'])
    assert.equal(count(pages.fr, new RegExp(`<${tag}[ >]`, 'g')), count(pages.en, new RegExp(`<${tag}[ >]`, 'g')), tag);
});

test('la version anglaise ne contient pas de phrase française', () => {
  const t = text(pages.en).replace('Français', '');
  for (const w of [' vous ', ' votre ', ' avec ', ' fichier', 'À compléter', 'demande ']) assert.ok(!t.includes(w), w);
});

test('ce qui manque est affiché, pas inventé', () => {
  assert.ok(count(pages.fr, /À compléter|à compléter/g) >= 6);
  assert.ok(count(pages.en, /To be confirmed|to be confirmed/g) >= 6);
});
