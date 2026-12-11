/**
 * Worker du site : sert les adresses /api/* (réservations du vide-grenier),
 * tout le reste est le site statique (dist), servi directement par Cloudflare.
 *
 * Public :
 *   GET  /api/vide-grenier/places               mètres occupés (sans aucun nom)
 * Gestion (cookie de session, mot de passe GESTION_MOT_DE_PASSE) :
 *   POST /api/vide-grenier/gestion/connexion    { motDePasse }
 *   POST /api/vide-grenier/gestion/deconnexion
 *   GET  /api/vide-grenier/gestion/etat         réservations et blocages
 *   POST /api/vide-grenier/gestion/reservations         créer
 *   PUT  /api/vide-grenier/gestion/reservations/:id     modifier (dont les mètres)
 *   DELETE /api/vide-grenier/gestion/reservations/:id   supprimer
 *   POST /api/vide-grenier/gestion/blocages     { metres, motif }  bloquer
 *   DELETE /api/vide-grenier/gestion/blocages   { metres }         débloquer
 *   GET  /api/vide-grenier/gestion/export.csv   liste des exposants
 */
import plan from '../src/data/plan-vide-grenier.json';

const BASE = '/api/vide-grenier';
const COOKIE = 'vg_session';
const DUREE_SESSION = 30 * 24 * 3600; // 30 jours
const METRES_MIN = 2;

/* ---------- Plan : où est chaque mètre ---------- */
const zones = Object.fromEntries(plan.zones.map((z) => [z.code, z]));
const metresDuPlan = new Map(); // id -> { rangee, index, zone }
for (const r of plan.rangees) r.metres.forEach((m, index) => metresDuPlan.set(m.id, { rangee: r.id, index, zone: r.zone }));

/**
 * Vérifie une liste de mètres : ils existent, et (sauf forcer) se suivent dans une même rangée,
 * au moins METRES_MIN. Renvoie un message d'erreur ou null.
 */
function verifierMetres(ids, forcer = false) {
  if (!Array.isArray(ids) || ids.length === 0) return 'Choisissez au moins un mètre.';
  if (new Set(ids).size !== ids.length) return 'Un même mètre apparaît deux fois.';
  const inconnus = ids.filter((id) => !metresDuPlan.has(id));
  if (inconnus.length) return `Mètres inconnus : ${inconnus.join(', ')}`;
  if (forcer) return null;
  if (ids.length < METRES_MIN) return `Il faut au moins ${METRES_MIN} mètres.`;
  const infos = ids.map((id) => metresDuPlan.get(id));
  if (new Set(infos.map((i) => i.rangee)).size > 1) return 'Les mètres doivent être dans une même rangée.';
  const index = infos.map((i) => i.index).sort((a, b) => a - b);
  if (index.some((v, i) => i > 0 && v !== index[i - 1] + 1)) return 'Les mètres doivent se suivre.';
  return null;
}

/** « Cour de l’école, rangée C3, mètres 4 à 6 » */
function decrireEmplacement(ids) {
  const parRangee = new Map();
  for (const id of ids) {
    const m = metresDuPlan.get(id);
    if (!m) continue;
    if (!parRangee.has(m.rangee)) parRangee.set(m.rangee, { zone: m.zone, nums: [] });
    parRangee.get(m.rangee).nums.push(m.index + 1);
  }
  return [...parRangee].map(([rangee, { zone, nums }]) => {
    nums.sort((a, b) => a - b);
    const suite = nums.every((n, i) => i === 0 || n === nums[i - 1] + 1);
    const metres = nums.length === 1 ? `mètre ${nums[0]}` : suite ? `mètres ${nums[0]} à ${nums.at(-1)}` : `mètres ${nums.join(', ')}`;
    return `${zones[zone]?.nom ?? zone}, rangée ${rangee}, ${metres}`;
  }).join(' ; ');
}

/* ---------- Réponses ---------- */
const json = (data, status = 200, entetes = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...entetes },
  });
const erreur = (message, status = 400, extra = {}) => json({ erreur: message, ...extra }, status);

/* ---------- Session de gestion ---------- */
const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function signer(secret, texte) {
  const cle = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64url(await crypto.subtle.sign('HMAC', cle, new TextEncoder().encode(texte)));
}
function egal(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
async function sessionValide(request, env) {
  if (!env.GESTION_MOT_DE_PASSE) return false;
  const cookie = (request.headers.get('cookie') ?? '').split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`));
  if (!cookie) return false;
  const [exp, sig] = cookie.slice(COOKIE.length + 1).split('.');
  if (!exp || !sig || Number(exp) < Date.now() / 1000) return false;
  return egal(sig, await signer(env.GESTION_MOT_DE_PASSE, `gestion:${exp}`));
}
const cookieSession = (valeur, maxAge) =>
  `${COOKIE}=${valeur}; Path=/api/vide-grenier/gestion; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;

/* ---------- Données ---------- */
const CHAMPS = ['nom', 'prenom', 'email', 'telephone', 'adresse', 'mode_paiement', 'note'];
const MODES = ['cheque', 'helloasso', 'especes', 'virement', 'gratuit'];

function lireReservation(corps, partiel = false) {
  const r = {};
  for (const c of CHAMPS) if (corps[c] !== undefined) r[c] = String(corps[c] ?? '').trim().slice(0, 500);
  if (corps.paye !== undefined) r.paye = corps.paye ? 1 : 0;
  if (corps.montant !== undefined) {
    const m = Math.round(Number(String(corps.montant).replace(',', '.')) * 100);
    if (!Number.isFinite(m) || m < 0) throw new Error('Montant invalide.');
    r.montant_centimes = m;
  }
  if (!partiel && !r.nom) throw new Error('Le nom est obligatoire.');
  if (partiel && r.nom === '') throw new Error('Le nom est obligatoire.');
  if (r.mode_paiement !== undefined && !MODES.includes(r.mode_paiement)) throw new Error('Mode de paiement inconnu.');
  return r;
}

async function conflits(env, metres, sauf = null) {
  const { results } = await env.DB.prepare(
    `SELECT metre FROM occupations WHERE metre IN (SELECT value FROM json_each(?)) AND (reservation_id IS NULL OR reservation_id IS NOT ?)`,
  ).bind(JSON.stringify(metres), sauf).all();
  return results.map((r) => r.metre);
}
const estConflit = (e) => /UNIQUE|PRIMARY KEY|constraint/i.test(String(e?.message ?? e));

async function etat(env) {
  const [{ results: reservations }, { results: occupations }] = await env.DB.batch([
    env.DB.prepare('SELECT * FROM reservations ORDER BY nom COLLATE NOCASE, prenom COLLATE NOCASE'),
    env.DB.prepare('SELECT metre, reservation_id, bloque FROM occupations'),
  ]);
  const metresPar = new Map();
  const bloques = {};
  for (const o of occupations) {
    if (o.reservation_id) {
      if (!metresPar.has(o.reservation_id)) metresPar.set(o.reservation_id, []);
      metresPar.get(o.reservation_id).push(o.metre);
    } else if (o.bloque !== null) bloques[o.metre] = o.bloque;
  }
  const ordre = (a, b) => {
    const ma = metresDuPlan.get(a), mb = metresDuPlan.get(b);
    return ma && mb ? ma.rangee.localeCompare(mb.rangee, 'fr', { numeric: true }) || ma.index - mb.index : a.localeCompare(b);
  };
  return {
    reservations: reservations.map(({ jeton, ...r }) => {
      const metres = (metresPar.get(r.id) ?? []).sort(ordre);
      return { ...r, metres, emplacement: decrireEmplacement(metres) };
    }),
    bloques,
  };
}

/* ---------- Export CSV ---------- */
const MODES_LIB = { cheque: 'Chèque', helloasso: 'HelloAsso', especes: 'Espèces', virement: 'Virement', gratuit: 'Gratuit' };
function csv(lignes) {
  const cell = (v) => {
    const s = String(v ?? '');
    return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return '﻿' + lignes.map((l) => l.map(cell).join(';')).join('\r\n') + '\r\n';
}

/* ---------- Routeur ---------- */
async function gestion(request, env, chemin) {
  const methode = request.method;

  if (chemin === '/connexion' && methode === 'POST') {
    if (!env.GESTION_MOT_DE_PASSE) return erreur('Mot de passe de gestion non configuré sur le serveur.', 503);
    const { motDePasse } = await request.json().catch(() => ({}));
    if (typeof motDePasse !== 'string' || !egal(await signer('x', motDePasse), await signer('x', env.GESTION_MOT_DE_PASSE))) {
      await new Promise((r) => setTimeout(r, 1000));
      return erreur('Mot de passe incorrect.', 401);
    }
    const exp = Math.floor(Date.now() / 1000) + DUREE_SESSION;
    return json({ ok: true }, 200, { 'set-cookie': cookieSession(`${exp}.${await signer(env.GESTION_MOT_DE_PASSE, `gestion:${exp}`)}`, DUREE_SESSION) });
  }
  if (chemin === '/deconnexion' && methode === 'POST') return json({ ok: true }, 200, { 'set-cookie': cookieSession('', 0) });

  if (!(await sessionValide(request, env))) return erreur('Connexion requise.', 401);
  // Les modifications n'acceptent que du JSON (protection contre les formulaires d'autres sites)
  if (methode !== 'GET' && !(request.headers.get('content-type') ?? '').includes('application/json')) return erreur('JSON attendu.', 415);

  if (chemin === '/etat' && methode === 'GET') return json(await etat(env));

  if (chemin === '/export.csv' && methode === 'GET') {
    const { reservations } = await etat(env);
    const lignes = [['N°', 'Nom', 'Prénom', 'Email', 'Téléphone', 'Adresse', 'Emplacement', 'Nb mètres', 'Montant (€)', 'Paiement', 'Payé', 'Source', 'Note', 'Créée le']];
    for (const r of reservations) {
      lignes.push([r.id, r.nom, r.prenom, r.email, r.telephone, r.adresse, r.emplacement, r.metres.length,
        (r.montant_centimes / 100).toFixed(2).replace('.', ','), MODES_LIB[r.mode_paiement] ?? r.mode_paiement,
        r.paye ? 'oui' : 'non', r.source === 'en_ligne' ? 'en ligne' : 'manuelle', r.note, r.cree_le.slice(0, 10)]);
    }
    return new Response(csv(lignes), {
      headers: {
        'content-type': 'text/csv; charset=utf-8',
        'content-disposition': `attachment; filename="exposants-vide-grenier-${new Date().toISOString().slice(0, 10)}.csv"`,
        'cache-control': 'no-store',
      },
    });
  }

  if (chemin === '/reservations' && methode === 'POST') {
    const corps = await request.json().catch(() => ({}));
    let r;
    try { r = lireReservation(corps); } catch (e) { return erreur(e.message); }
    const probleme = verifierMetres(corps.metres, !!corps.forcer);
    if (probleme) return erreur(probleme);
    const cols = Object.keys(r);
    const jeton = crypto.randomUUID();
    try {
      // Une seule transaction : si un mètre est déjà pris, rien n'est enregistré.
      await env.DB.batch([
        env.DB.prepare(`INSERT INTO reservations (jeton, ${cols.join(', ')}, source) VALUES (?, ${cols.map(() => '?').join(', ')}, 'manuel')`).bind(jeton, ...cols.map((c) => r[c])),
        env.DB.prepare('INSERT INTO occupations (metre, reservation_id) SELECT value, (SELECT id FROM reservations WHERE jeton = ?) FROM json_each(?)').bind(jeton, JSON.stringify(corps.metres)),
      ]);
    } catch (e) {
      if (estConflit(e)) return erreur('Certains mètres sont déjà pris.', 409, { pris: await conflits(env, corps.metres) });
      throw e;
    }
    const { id } = await env.DB.prepare('SELECT id FROM reservations WHERE jeton = ?').bind(jeton).first();
    return json({ ...(await etat(env)), id }, 201);
  }

  const m = chemin.match(/^\/reservations\/(\d+)$/);
  if (m) {
    const id = Number(m[1]);
    const existe = await env.DB.prepare('SELECT id FROM reservations WHERE id = ?').bind(id).first();
    if (!existe) return erreur('Réservation introuvable.', 404);
    if (methode === 'DELETE') {
      await env.DB.batch([
        env.DB.prepare('DELETE FROM occupations WHERE reservation_id = ?').bind(id),
        env.DB.prepare('DELETE FROM reservations WHERE id = ?').bind(id),
      ]);
      return json(await etat(env));
    }
    if (methode === 'PUT') {
      const corps = await request.json().catch(() => ({}));
      let r;
      try { r = lireReservation(corps, true); } catch (e) { return erreur(e.message); }
      const requetes = [];
      const cols = Object.keys(r);
      if (cols.length) {
        requetes.push(env.DB.prepare(`UPDATE reservations SET ${cols.map((c) => `${c} = ?`).join(', ')}, maj_le = strftime('%Y-%m-%dT%H:%M:%SZ', 'now') WHERE id = ?`).bind(...cols.map((c) => r[c]), id));
      }
      if (corps.metres !== undefined) {
        const probleme = verifierMetres(corps.metres, !!corps.forcer);
        if (probleme) return erreur(probleme);
        requetes.push(
          env.DB.prepare('DELETE FROM occupations WHERE reservation_id = ?').bind(id),
          env.DB.prepare('INSERT INTO occupations (metre, reservation_id) SELECT value, ? FROM json_each(?)').bind(id, JSON.stringify(corps.metres)),
        );
      }
      if (!requetes.length) return erreur('Rien à modifier.');
      try {
        await env.DB.batch(requetes);
      } catch (e) {
        if (estConflit(e)) return erreur('Certains mètres sont déjà pris.', 409, { pris: await conflits(env, corps.metres, id) });
        throw e;
      }
      return json(await etat(env));
    }
  }

  if (chemin === '/blocages') {
    const corps = await request.json().catch(() => ({}));
    const probleme = verifierMetres(corps.metres, true);
    if (probleme) return erreur(probleme);
    if (methode === 'POST') {
      const motif = String(corps.motif ?? '').trim().slice(0, 200) || 'bloqué';
      try {
        await env.DB.prepare('INSERT INTO occupations (metre, bloque) SELECT value, ? FROM json_each(?)').bind(motif, JSON.stringify(corps.metres)).run();
      } catch (e) {
        if (estConflit(e)) return erreur('Certains mètres sont déjà pris.', 409, { pris: await conflits(env, corps.metres) });
        throw e;
      }
      return json(await etat(env));
    }
    if (methode === 'DELETE') {
      await env.DB.prepare('DELETE FROM occupations WHERE reservation_id IS NULL AND metre IN (SELECT value FROM json_each(?))').bind(JSON.stringify(corps.metres)).run();
      return json(await etat(env));
    }
  }

  return erreur('Adresse inconnue.', 404);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith(`${BASE}/`)) return env.ASSETS.fetch(request);
    try {
      if (url.pathname === `${BASE}/places` && request.method === 'GET') {
        const { results } = await env.DB.prepare('SELECT metre, reservation_id FROM occupations').all();
        const occupes = Object.fromEntries(results.map((o) => [o.metre, o.reservation_id ? 'reserve' : 'bloque']));
        return json({ occupes, total: metresDuPlan.size, libres: metresDuPlan.size - results.filter((o) => metresDuPlan.has(o.metre)).length });
      }
      if (url.pathname.startsWith(`${BASE}/gestion/`)) return await gestion(request, env, url.pathname.slice(`${BASE}/gestion`.length));
      return erreur('Adresse inconnue.', 404);
    } catch (e) {
      console.error(e);
      return erreur('Erreur du serveur.', 500);
    }
  },
};
