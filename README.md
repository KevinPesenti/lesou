# Le Sou des écoles de Boëge – site internet

Site de l’association de parents d’élèves de l’école publique de Boëge.
Il remplace les anciens sites WordPress.com et Weebly.

## Comment c’est fait

| Rôle | Outil | Coût |
|---|---|---|
| Pages du site | [Astro](https://astro.build) (site statique, dossier `src/`) | gratuit |
| Back-office des éditrices | [Sanity](https://www.sanity.io) (projet `4lcj5kde`), embarqué sur `/admin` | gratuit jusqu’à 20 utilisateurs |
| Hébergement | Cloudflare Workers (fichiers statiques), déployé par GitHub Actions | gratuit |
| Code source | GitHub, dépôt `KevinPesenti/lesou` | gratuit |
| Nom de domaine | `lesoudeboege.fr`, réservé chez OVH, DNS délégués à Cloudflare | ≈ 10 €/an |

Le contenu (articles, pages, agenda, bureau, partenaires, paramètres) vit dans Sanity.
Le code (design, structure des pages) vit dans ce dépôt. Les deux sont indépendants :
on peut refaire le design sans toucher au contenu, et inversement.

## Pour les membres du bureau

1. Ouvrir `https://lesoudeboege.fr/admin` et se connecter avec l’adresse email invitée
   (ou un compte Google).
2. Dans **Actualités**, cliquer sur « + », remplir le titre, cliquer sur « Générer »
   à côté de l’adresse, ajouter une image, écrire le texte, glisser les PDF dans
   « Documents joints », puis **Publier**.
3. Le site se met à jour tout seul en une à deux minutes.

Les autres rubriques fonctionnent pareil : **Agenda** (une fiche par date, le prochain
événement s’affiche en grand sur l’accueil), **Pages** (textes libres), **Le bureau**,
**Partenaires**, **Memento** (une fiche par contact utile), et **Paramètres du site**
(email, Facebook, HelloAsso, phrase d’accueil, et le bloc **Cotisation** : montants,
bulletin PDF, texte, à quoi sert la cotisation).

Le **Bandeau d’annonce** (Paramètres du site) affiche un mot punaisé en haut de toutes les
pages tant que « Afficher le bandeau » est coché : annulation, report, rappel.

Avant de publier des photos, le script `scripts/photos/preparer-photos.py` les réduit,
retire les métadonnées (position GPS) et floute les visages. Relire le résultat avant
de les envoyer dans le Studio.

Le bloc **Galerie photos** (bouton « + » dans le texte) affiche une mosaïque de photos avec
agrandissement au clic ; on peut y glisser plusieurs photos d’un coup.

L’agenda est aussi disponible en calendrier : `/agenda.ics` (tout l’année, abonnable) et un
fichier par événement via « Ajouter à mon calendrier ».

Dans l’Agenda, la case **Date à confirmer** affiche une étiquette « date à confirmer »
sur le site : inutile de l’écrire dans la description.

Dans le texte d’un article ou d’une page, le bouton « + » propose, en plus des images et
documents, un bloc **Questions fréquentes** : une liste de questions/réponses qui s’affiche
en accordéon coloré sur le site.

Les pages Cotisation et Memento ont une mise en page dédiée : leur contenu se modifie
dans Paramètres du site et dans Memento, pas dans Pages. La page Nous contacter affiche
d’abord un encart WhatsApp (le lien du groupe s’obtient par email, il n’est jamais publié),
puis le contenu de la page « contact » de Pages.

Pour inviter une nouvelle personne : https://www.sanity.io/manage/project/4lcj5kde/members
(rôle « Editor »).

### Emplacements du vide-grenier

La page **`/gestion-vide-grenier`** (protégée par un mot de passe) affiche le plan des mètres de
l’école. On y clique sur des mètres libres pour créer une réservation (chèque, espèces…), on
ouvre une réservation en cliquant sur un mètre réservé ou une ligne de la liste, on bloque des
mètres (passage, buvette) et on exporte la liste des exposants en CSV. En orange : réservé mais
pas encore payé.

Règle : au moins 2 mètres qui se suivent dans une même rangée. La page propose de passer outre
si besoin.

Dans le Studio, **Vide-grenier → Inscription → Afficher le plan des emplacements** montre le
plan sur la page publique, avec les mètres libres en temps réel (sans aucun nom).

## Pour la personne qui s’occupe du code

```bash
npm install
cp .env.example .env        # puis renseigner SANITY_WRITE_TOKEN si besoin du script d’import
npm run dev                 # http://localhost:4321 et http://localhost:4321/admin
npm run build               # génère dist/
```

- `src/sanity/schemaTypes/` : les types de contenu (ce que voient les éditrices).
- `src/lib/sanity.ts` : les requêtes GROQ et les helpers de dates.
- `src/pages/`, `src/components/`, `src/styles/global.css` : le site lui-même.
- `scripts/brouillon-article.mjs` : crée un article en brouillon dans Sanity depuis un
  fichier texte (format décrit en tête du script) ; on relit et publie dans `/admin`.
- `scripts/import-wordpress.mjs` : import depuis l’ancien WordPress (idempotent,
  `--dry-run` pour simuler).

### Comment le site est mis en ligne

Le site est servi par un **Cloudflare Worker** nommé `lesou` (fichiers statiques du
dossier `dist`, configuration dans `wrangler.jsonc`). Il est reconstruit et redéployé
par la GitHub Action `.github/workflows/deploy.yml` dans trois cas :

- à chaque push sur `main` ;
- quand quelqu’un publie dans le Studio Sanity : un webhook Sanity
  (https://www.sanity.io/manage/project/4lcj5kde/api#webhooks) appelle
  `https://api.github.com/repos/KevinPesenti/lesou/dispatches` avec un jeton GitHub
  et le corps `{"event_type": "sanity-publish"}` ;
- chaque nuit à 2 h UTC, pour que l’agenda fasse basculer tout seul les
  événements passés (le site est statique, les dates sont calculées au build).

Un déploiement prend environ 1 min 30. Le journal est dans l’onglet Actions du dépôt.
Pour relancer à la main : onglet Actions → « Déployer le site » → « Run workflow ».

Secrets utilisés par l’Action (Settings → Secrets and variables → Actions) :
`CLOUDFLARE_API_TOKEN` (jeton « Edit Cloudflare Workers ») et `CLOUDFLARE_ACCOUNT_ID`.
Le jeton GitHub du webhook Sanity est un *fine-grained token* limité au dépôt,
permission « Contents : read and write » ; il doit être renouvelé à son expiration.

Réglages faits dans Cloudflare, à refaire si le site change d’hébergeur :

- domaine `lesoudeboege.fr` ajouté comme site Cloudflare (plan Free), serveurs de
  noms `rayden.ns.cloudflare.com` et `rosa.ns.cloudflare.com` renseignés chez OVH,
  DNSSEC désactivé chez OVH ;
- Worker → Settings → Domains & Routes : `lesoudeboege.fr` et `www.lesoudeboege.fr` ;
- SSL/TLS → Edge Certificates : « Always Use HTTPS » ;
- Rules → Redirect Rules : modèle « Redirect from WWW to Root » ;
- Sanity → API → CORS origins : `https://lesoudeboege.fr` avec « allow credentials »
  (indispensable pour que `/admin` fonctionne).

Le build automatique intégré à Cloudflare (« Workers Builds ») n’est pas utilisé :
c’est l’Action GitHub qui déploie.

### Réservations du vide-grenier (Worker + D1)

Le Worker `worker/index.js` répond aux adresses `/api/vide-grenier/*` ; tout le reste est le site
statique. Les réservations sont dans la base Cloudflare D1 `lesou-vide-grenier` (gratuite) :

- schéma : `migrations/`, à appliquer avec
  `npx wrangler d1 migrations apply lesou-vide-grenier --remote` ;
- mot de passe de la page de gestion : `npx wrangler secret put GESTION_MOT_DE_PASSE`
  (le changer déconnecte toutes les sessions) ;
- plan : `src/data/plan-vide-grenier.json`, généré depuis le fichier Excel de l’école par
  `python3 -I scripts/vide-grenier/plan-depuis-excel.py "reservations places.xlsx"`.
  Les identifiants des mètres (`C3-12`) servent de clé dans la base : si le plan change alors que
  des réservations existent, vérifier qu’elles tombent toujours au bon endroit.
- tester en local : `npm run build`, `npx wrangler d1 migrations apply lesou-vide-grenier --local`,
  puis `npx wrangler dev --var GESTION_MOT_DE_PASSE:test`.
- sauvegarde : `npx wrangler d1 export lesou-vide-grenier --remote --output sauvegarde.sql`
  (D1 garde aussi 30 jours d’historique, restaurable avec `wrangler d1 time-travel`).

### Passation

Changer l’email du propriétaire sur Sanity (Members), Cloudflare (dont la base D1 du vide-grenier), GitHub (ou
transférer le dépôt) et OVH pour le domaine. Si le dépôt change de compte GitHub,
recréer le jeton du webhook Sanity et les deux secrets de l’Action.
