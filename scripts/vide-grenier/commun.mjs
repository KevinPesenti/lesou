/**
 * Outils partagés par les PDF du vide-grenier (règlement, bulletin d'inscription) :
 * lecture du document « Vide-grenier » dans Sanity, styles aux couleurs du site, rendu A4 avec Playwright.
 * Playwright n'est pas une dépendance du projet : indiquer son chemin avec PW=…/playwright/index.js
 * (et EXE=… pour un Chromium précis si besoin).
 */
import { createClient } from '@sanity/client';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, resolve } from 'node:path';
import { writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';

export const ici = dirname(fileURLToPath(import.meta.url));
const racine = resolve(ici, '../..');
export const fichier = (p) => pathToFileURL(resolve(racine, p)).href;
export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
export const euros = (n) => `${n} €`;

const TZ = 'Europe/Paris';
const heure = (iso) => {
  const [hh, mm] = new Intl.DateTimeFormat('fr-FR', { hour: 'numeric', minute: '2-digit', timeZone: TZ }).format(new Date(iso)).split(':');
  return mm === '00' ? `${Number(hh)}h` : `${Number(hh)}h${mm}`;
};
const premier = (s) => s.replace(/(^|\s)1 /, '$11er ');

export async function chargerVideGrenier() {
  const client = createClient({ projectId: '4lcj5kde', dataset: 'production', apiVersion: '2024-01-01', useCdn: false });
  const vg = await client.fetch(`*[_id == "videGrenier"][0]{ ..., evenement->{ debut, fin, lieu } }`);
  const ev = vg.evenement;
  const jour = premier(
    new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: TZ }).format(new Date(ev.debut)),
  ).replace(/^./, (c) => c.toUpperCase());
  const limite = vg.dateLimite
    ? premier(new Date(`${vg.dateLimite}T12:00:00`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))
    : null;
  return {
    vg,
    jour,
    horaires: `${heure(ev.debut)} – ${heure(ev.fin)}`,
    lieu: [ev.lieu, vg.adresse].filter(Boolean).join(', '),
    annee: new Date(ev.debut).getFullYear(),
    limite,
  };
}

export const CSS = `
@font-face { font-family: Fredoka; src: url(${fichier('node_modules/@fontsource-variable/fredoka/files/fredoka-latin-wght-normal.woff2')}); font-weight: 300 700; }
@font-face { font-family: Hanken; src: url(${fichier('node_modules/@fontsource-variable/hanken-grotesk/files/hanken-grotesk-latin-wght-normal.woff2')}); font-weight: 100 900; }
@font-face { font-family: Caveat; src: url(${fichier('node_modules/@fontsource/caveat/files/caveat-latin-600-normal.woff2')}); font-weight: 600; }
@page { size: A4; margin: 0; }
* { box-sizing: border-box; margin: 0; }
html, body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { font-family: Hanken; font-size: 10.4pt; line-height: 1.45; color: #24302c; }
.page { width: 210mm; height: 297mm; position: relative; overflow: hidden; background: var(--fond, #fbf7ef); break-after: page; }
.page:last-child { break-after: auto; }
.arc { height: 4mm; background: linear-gradient(90deg, #e0533f 0 20%, #f08a3e 20% 40%, #f3c74f 40% 60%, #6db36b 60% 80%, #4f9bd9 80%); }
.entete { background: #2e4a42; color: #f6f1e6; padding: 9mm 16mm 8mm; display: flex; gap: 7mm; align-items: center; }
.entete img { width: 26mm; height: 26mm; border-radius: 50%; background: #fff; flex: none; }
.sur { font-family: Caveat; font-size: 15pt; color: rgba(246,241,230,.75); line-height: 1; }
h1 { font-family: Fredoka; font-weight: 600; font-size: 27pt; line-height: 1.05; margin: 1mm 0 1.5mm; }
.date { font-family: Caveat; font-weight: 600; font-size: 19pt; color: #f3c74f; line-height: 1.1; }
.lieu { font-size: 10pt; color: rgba(246,241,230,.85); margin-top: 1mm; }
/* Variante « à imprimer » : fond blanc, en-tête clair, pour économiser l'encre des exposants */
.page--clair { --fond: #fff; }
.page--clair .entete { background: none; color: #24302c; padding: 7mm 16mm 4mm; border-bottom: 0.4mm solid #e6ddcb; }
.page--clair .entete img { width: 21mm; height: 21mm; }
.page--clair .sur { color: #5a665f; }
.page--clair h1 { color: #2e4a42; font-size: 23pt; }
.page--clair .date { color: #d9534a; font-size: 17pt; }
.page--clair .lieu { color: #5a665f; }
main { padding: 8mm 16mm 0; }
h2 { font-family: Fredoka; font-weight: 600; font-size: 15pt; color: #2e4a42; margin-bottom: 3mm; }
.pied { position: absolute; left: 0; right: 0; bottom: 0; }
.pied p { padding: 4mm 16mm; font-size: 8.8pt; color: #5a665f; display: flex; justify-content: space-between; }
`;

export const entete = ({ titre, jour, horaires, lieu }) => `
<div class="arc"></div>
<header class="entete">
  <img src="${fichier('public/logo.png')}" alt="">
  <div>
    <p class="sur">Le Sou des écoles de Boëge</p>
    <h1>${esc(titre)}</h1>
    <p class="date">${esc(jour)} · ${esc(horaires)}</p>
    <p class="lieu">${esc(lieu)}</p>
  </div>
</header>`;

export const pied = (droite = 'lesoudeboege@gmail.com · lesoudeboege.fr/vide-grenier') => `
<footer class="pied"><div class="arc"></div><p><span>Le Sou des écoles de Boëge · association de parents d’élèves</span><span>${droite}</span></p></footer>`;

/** Règlement numéroté, partagé par le PDF du règlement et le verso du bulletin. */
export const CSS_REGLEMENT = `
ol.reglement { list-style: none; padding: 0; counter-reset: a; display: grid; gap: 2.4mm; }
ol.reglement li { counter-increment: a; position: relative; padding-left: 10mm; }
ol.reglement li::before { content: counter(a); position: absolute; left: 0; top: -.2mm; width: 6.4mm; height: 6.4mm; border-radius: 50%; background: var(--c); color: #fff; font-family: Fredoka; font-weight: 600; font-size: 9.5pt; display: grid; place-items: center; }
ol.reglement li:nth-child(5n+1) { --c: #e0533f } ol.reglement li:nth-child(5n+2) { --c: #f08a3e } ol.reglement li:nth-child(5n+3) { --c: #e2b22f } ol.reglement li:nth-child(5n+4) { --c: #6db36b } ol.reglement li:nth-child(5n) { --c: #4f9bd9 }
.accord { margin-top: 6mm; padding: 3.5mm 4.5mm; border-left: 1.2mm solid #2e4a42; background: #f3ecdd; border-radius: 0 3mm 3mm 0; font-weight: 600; }
`;
export const reglement = (vg) => `<ol class="reglement">${vg.reglement.map((r) => `<li>${esc(r)}</li>`).join('')}</ol>`;

/** Rend les pages en PDF A4. `apercu` : dossier où écrire un PNG par page (facultatif). */
export async function rendrePdf({ html, sortie, apercu }) {
  const pw = await import(process.env.PW ? pathToFileURL(process.env.PW).href : 'playwright');
  const chromium = pw.chromium ?? pw.default.chromium;
  const navigateur = await chromium.launch(process.env.EXE ? { executablePath: process.env.EXE } : {});
  const page = await navigateur.newPage({ viewport: { width: 794, height: 1123 } });
  const temp = resolve(tmpdir(), `vide-grenier-${process.pid}.html`);
  writeFileSync(temp, html);
  try {
    await page.goto(pathToFileURL(temp).href, { waitUntil: 'load' });
    await page.emulateMedia({ media: 'print' });
    await page.evaluate(() => document.fonts.ready);
    await page.pdf({ path: sortie, format: 'A4', printBackground: true, preferCSSPageSize: true });
    if (apercu) {
      const pages = page.locator('.page');
      for (let i = 0; i < (await pages.count()); i++) await pages.nth(i).screenshot({ path: resolve(apercu, `apercu-${i + 1}.png`) });
    }
  } finally {
    await navigateur.close();
    rmSync(temp, { force: true });
  }
  console.log(sortie);
}
