// @ts-check
import { defineConfig } from 'astro/config';
import sanity from '@sanity/astro';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';

const SITE = process.env.PUBLIC_SITE_URL || 'https://lesoudeboege.fr';

// Pages « discrètes » à garder hors du plan du site : le vide-grenier tant que
// la case « Rendre la page visible de tous » n'est pas cochée dans le Studio,
// et les articles marqués « Article discret ».
const pagesDiscretes = ['/admin', '/gestion-vide-grenier'];
try {
  const requete = encodeURIComponent('*[_id == "videGrenier"][0].dansMenu');
  const reponse = await fetch(`https://4lcj5kde.api.sanity.io/v2026-10-01/data/query/production?query=${requete}`);
  const { result } = await reponse.json();
  if (result !== true) pagesDiscretes.push('/vide-grenier');
} catch {
  pagesDiscretes.push('/vide-grenier');
}
try {
  const requete = encodeURIComponent('*[_type == "article" && discret == true].slug.current');
  const reponse = await fetch(`https://4lcj5kde.api.sanity.io/v2026-10-01/data/query/production?query=${requete}`);
  const { result } = await reponse.json();
  for (const slug of result ?? []) pagesDiscretes.push(`/actualites/${slug}`);
} catch {
  // En cas d'échec, les articles discrets restent protégés par leur balise noindex.
}

export default defineConfig({
  site: SITE,
  output: 'static',
  trailingSlash: 'never',
  integrations: [
    sanity({
      projectId: '4lcj5kde',
      dataset: 'production',
      apiVersion: '2026-10-01',
      useCdn: false,
      // Le back-office est accessible sur /admin
      studioBasePath: '/admin',
    }),
    react(),
    sitemap({ filter: (page) => !pagesDiscretes.some((p) => new URL(page).pathname.startsWith(p)) }),
  ],
  // En développement, les adresses /api/* (réservations du vide-grenier) sont confiées au Worker
  // lancé à côté par « npm run dev:api » (wrangler, port 8787).
  vite: {
    server: { proxy: { '/api': 'http://localhost:8787' } },
  },
});
