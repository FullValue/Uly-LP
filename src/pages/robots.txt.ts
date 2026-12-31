// Sans SITE_URL (adresse définitive), le site n'est pas proposé aux moteurs.
export const GET = () => {
  const u = process.env.SITE_URL?.replace(/\/$/, '');
  return new Response(u ? `User-agent: *\nAllow: /\nSitemap: ${u}/sitemap.xml\n` : 'User-agent: *\nDisallow: /\n');
};
