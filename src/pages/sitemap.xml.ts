export const GET = () => {
  const b = (process.env.SITE_URL || 'http://localhost:4321').replace(/\/$/, ''), l = { fr: `${b}/`, en: `${b}/en/` };
  const alt = `<xhtml:link rel="alternate" hreflang="fr" href="${l.fr}"/><xhtml:link rel="alternate" hreflang="en" href="${l.en}"/><xhtml:link rel="alternate" hreflang="x-default" href="${l.fr}"/>`;
  const urls = Object.values(l).map((u) => `<url><loc>${u}</loc>${alt}</url>`).join('');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls}</urlset>`, { headers: { 'Content-Type': 'application/xml' } });
};
