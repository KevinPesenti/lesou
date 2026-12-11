/**
 * Crée ou met à jour un article en BROUILLON dans Sanity, à partir d'un fichier texte.
 * Rien n'est publié : on relit dans /admin, puis on clique sur « Publier ».
 *
 *   node scripts/brouillon-article.mjs articles/mon-article.md            # crée le brouillon
 *   node scripts/brouillon-article.mjs articles/mon-article.md --dry-run  # affiche sans écrire
 *   node scripts/brouillon-article.mjs articles/mon-article.md --force    # écrase un brouillon existant
 *
 * Nécessite SANITY_WRITE_TOKEN dans .env (rôle « editor »).
 *
 * Format du fichier :
 *
 *   ---
 *   titre: Le titre de l'article
 *   slug: le-titre            (facultatif, déduit du titre)
 *   resume: Deux ou trois phrases pour l'accueil.
 *   discret: false            (facultatif)
 *   date: 2026-12-11          (facultatif, maintenant par défaut)
 *   image: chemin/vers/image.jpg   (facultatif, relatif au fichier)
 *   imageAlt: Description de l'image
 *   ---
 *
 *   Paragraphe avec **gras**, *italique* et [lien](https://exemple.fr).
 *
 *   ## Titre       ### Sous-titre       > Citation
 *   - liste à puces                     1. liste numérotée
 *   ![description](photo.jpg "légende facultative")
 *
 *   Blocs spéciaux, en JSON dans un bloc de code :
 *   ```encadre
 *   { "surTitre": "…", "titre": "…", "texte": "…", "ton": "papier|ardoise|manuscrit", "lien": "https://…", "libelleLien": "…" }
 *   ```
 *   ```faq
 *   { "titre": "Questions fréquentes", "questions": [{ "question": "…", "reponse": "…" }] }
 *   ```
 *   ```carte
 *   { "titre": "…", "plats": [{ "nom": "…", "description": "…", "prix": "12 €", "vegetarien": true }] }
 *   ```
 */
import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve, basename } from 'node:path';
import { createClient } from '@sanity/client';

const args = process.argv.slice(2);
const DRY = args.includes('--dry-run');
const FORCE = args.includes('--force');
const fichier = args.find((a) => !a.startsWith('--'));
if (!fichier) throw new Error('Usage : node scripts/brouillon-article.mjs <fichier.md> [--dry-run] [--force]');

const env = Object.fromEntries(
  readFileSync(new URL('../.env', import.meta.url), 'utf8')
    .split('\n')
    .filter((l) => l.includes('=') && !l.trim().startsWith('#'))
    .map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]),
);
if (!env.SANITY_WRITE_TOKEN && !DRY) throw new Error('SANITY_WRITE_TOKEN manquant dans .env');

const client = createClient({
  projectId: env.PUBLIC_SANITY_PROJECT_ID || '4lcj5kde',
  dataset: env.PUBLIC_SANITY_DATASET || 'production',
  apiVersion: '2026-10-01',
  token: env.SANITY_WRITE_TOKEN,
  useCdn: false,
  perspective: 'raw',
});

const key = () => Math.random().toString(36).slice(2, 10);
const slugify = (s) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);

/* ---------- Lecture du fichier ---------- */
const source = readFileSync(fichier, 'utf8').replace(/\r\n/g, '\n');
const dossier = dirname(resolve(fichier));
const fm = source.match(/^---\n([\s\S]*?)\n---\n/);
if (!fm) throw new Error('En-tête --- … --- manquant en haut du fichier');
const meta = Object.fromEntries(
  fm[1].split('\n').filter((l) => l.includes(':')).map((l) => {
    const i = l.indexOf(':');
    return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
  }),
);
const corpsTexte = source.slice(fm[0].length);
if (!meta.titre) throw new Error('« titre » manquant dans l’en-tête');

/* ---------- Texte enrichi : **gras**, *italique*, [lien](url) ---------- */
function inline(texte) {
  const children = [];
  const markDefs = [];
  const re = /\*\*(.+?)\*\*|\*(.+?)\*|\[(.+?)\]\((\S+?)\)/g;
  let dernier = 0;
  let m;
  const span = (text, marks = []) => text && children.push({ _type: 'span', _key: key(), text, marks });
  while ((m = re.exec(texte))) {
    span(texte.slice(dernier, m.index));
    if (m[1] !== undefined) span(m[1], ['strong']);
    else if (m[2] !== undefined) span(m[2], ['em']);
    else {
      const k = key();
      markDefs.push({ _type: 'link', _key: k, href: m[4] });
      span(m[3], [k]);
    }
    dernier = re.lastIndex;
  }
  span(texte.slice(dernier));
  if (!children.length) span(' ');
  return { children, markDefs };
}
const bloc = (texte, style = 'normal', liste) => ({
  _type: 'block', _key: key(), style,
  ...(liste ? { listItem: liste, level: 1 } : {}),
  ...inline(texte),
});

/* ---------- Images ---------- */
async function image(chemin) {
  const p = resolve(dossier, chemin);
  if (!existsSync(p)) throw new Error(`Image introuvable : ${p}`);
  if (DRY) return { _type: 'reference', _ref: `(image ${basename(p)})` };
  const asset = await client.assets.upload('image', readFileSync(p), { filename: basename(p) });
  return { _type: 'reference', _ref: asset._id };
}

/* ---------- Blocs spéciaux ---------- */
function special(type, json) {
  const d = JSON.parse(json);
  if (type === 'encadre') {
    if (!d.titre) throw new Error('Encadré sans titre');
    return { _type: 'encadre', _key: key(), ton: 'papier', ...d };
  }
  if (type === 'faq') {
    return {
      _type: 'faq', _key: key(), titre: d.titre || 'Questions fréquentes',
      questions: d.questions.map((q) => ({ _type: 'qr', _key: key(), question: q.question, reponse: q.reponse })),
    };
  }
  if (type === 'carte') {
    return { _type: 'carte', _key: key(), titre: d.titre, plats: d.plats.map((p) => ({ _type: 'plat', _key: key(), ...p })) };
  }
  throw new Error(`Bloc inconnu : ${type} (encadre, faq ou carte)`);
}

/* ---------- Conversion du corps ---------- */
async function convertir(texte) {
  const lignes = texte.split('\n');
  const out = [];
  let para = [];
  const finPara = () => {
    if (para.length) out.push(bloc(para.join(' ')));
    para = [];
  };
  for (let i = 0; i < lignes.length; i++) {
    const l = lignes[i];
    const t = l.trim();
    let m;
    if ((m = t.match(/^```(\w+)$/))) {
      finPara();
      const contenu = [];
      while (++i < lignes.length && lignes[i].trim() !== '```') contenu.push(lignes[i]);
      out.push(special(m[1], contenu.join('\n')));
    } else if (!t) finPara();
    else if ((m = t.match(/^(#{2,3}) (.+)$/))) { finPara(); out.push(bloc(m[2], m[1] === '##' ? 'h2' : 'h3')); }
    else if ((m = t.match(/^> (.+)$/))) { finPara(); out.push(bloc(m[1], 'blockquote')); }
    else if ((m = t.match(/^[-*] (.+)$/))) { finPara(); out.push(bloc(m[1], 'normal', 'bullet')); }
    else if ((m = t.match(/^\d+\. (.+)$/))) { finPara(); out.push(bloc(m[1], 'normal', 'number')); }
    else if ((m = t.match(/^!\[(.*?)\]\((\S+?)(?: "(.*?)")?\)$/))) {
      finPara();
      out.push({ _type: 'image', _key: key(), asset: await image(m[2]), alt: m[1] || undefined, legende: m[3] || undefined });
    } else para.push(t);
  }
  finPara();
  return out;
}

/* ---------- Envoi ---------- */
const slug = meta.slug || slugify(meta.titre);
const existant = DRY ? null : await client.fetch(
  `*[_type == "article" && slug.current == $slug][0]{_id}`, { slug },
);
const idPublie = (existant?._id || `article-${slug}`).replace(/^drafts\./, '');
const idBrouillon = `drafts.${idPublie}`;

if (!DRY && !FORCE && (await client.getDocument(idBrouillon))) {
  throw new Error(
    `Un brouillon existe déjà pour « ${slug} » : il a peut-être été retouché dans le Studio.\n` +
    'Relancez avec --force pour l’écraser.',
  );
}

const doc = {
  _id: idBrouillon,
  _type: 'article',
  titre: meta.titre,
  slug: { _type: 'slug', current: slug },
  date: meta.date ? new Date(meta.date).toISOString() : new Date().toISOString(),
  resume: meta.resume || undefined,
  discret: meta.discret === 'true',
  corps: await convertir(corpsTexte),
};
if (meta.image) doc.image = { _type: 'image', asset: await image(meta.image), alt: meta.imageAlt || undefined };

if (DRY) {
  console.log(JSON.stringify(doc, null, 2));
} else {
  await client.createOrReplace(doc);
  console.log(`Brouillon enregistré : ${idBrouillon}`);
  console.log(`À relire et publier sur https://lesoudeboege.fr/admin#/intent/edit/id=${idPublie};type=article`);
}
