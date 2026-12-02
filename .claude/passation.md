Machine : Y0009443
2026-12-02

# Passation — vide-grenier du Sou (samedi 1er mai 2027, 9h–17h, école élémentaire, 46 rue de la Menoge)

## Objectif en cours
Page d'info `/vide-grenier` + inscription des exposants via HelloAsso + bulletin papier et règlement en PDF.

## Fait
- Schéma Sanity `videGrenier` (document unique, `src/sanity/schemaTypes/videGrenier.ts`), entrée « Vide-grenier » dans le Studio.
  Date/horaires/lieu lus depuis l'événement `ev-2027-05-01`.
- Page `src/pages/vide-grenier.astro` : en-tête ardoise, tarifs (5 €/m ext., 7 €/m int.), inscription
  (en ligne + courrier), widget HelloAsso intégré (iframe `/widget`), jour J, à prévoir, règlement (11 articles), FAQ (9).
- Page **discrète** : champ `dansMenu` (faux) → pas de lien menu, `noindex`, exclue du sitemap (`astro.config.mjs`).
- PDF générés par `scripts/vide-grenier/` (`reglement-pdf.mjs`, `bulletin-pdf.mjs`, `commun.mjs`), commités.
- Contenu Sanity rempli (textes, règlement, FAQ, lien HelloAsso, adresse d'envoi). Événement agenda → lien HelloAsso.
- README : section déploiement mise à jour (Cloudflare Workers + GitHub Action + webhook Sanity).

## État actuel
- En ligne et vérifié : https://lesoudeboege.fr/vide-grenier (200, noindex, widget OK, absente du menu et du sitemap).
- `astro build` passe. `astro check` ne marche pas avec TypeScript 7 (connu, ignoré). Pas de tests automatisés.
- Bulletin PDF **pas encore déposé** dans le Studio (attend validation). Date limite vide → page affiche « bientôt dévoilée ».

## Régénérer les PDF
Playwright n'est pas une dépendance du projet :
`PW=<chemin>/node_modules/playwright/index.js EXE=<chromium> node scripts/vide-grenier/bulletin-pdf.mjs`
(idem `reglement-pdf.mjs` ; `APERCU=<dossier>` pour des PNG). Chemins propres à chaque PC.
Écriture Sanity par script : `SANITY_WRITE_TOKEN` dans `.env` (jamais commité).

## Prochaines étapes
1. Saisir la date limite dans le Studio, régénérer les deux PDF, recommiter.
2. Corriger l'ordre du chèque si besoin (champ `ordreCheque`), régénérer.
3. Déposer le bulletin PDF dans le Studio (champ `bulletin`).
4. Adapter page + bulletin aux longueurs prédéfinies HelloAsso (2, 3, 4 m…) quand les tarifs sont fixés.
5. Rappeler de remplacer sur HelloAsso le règlement à 10 articles par celui à 11, et le texte de description.
6. Le jour de l'annonce : cocher « Rendre la page visible de tous » dans le Studio.

## Décisions et préférences
- Pas d'espèces : carte (HelloAsso) ou chèque uniquement.
- Le Sou ne gagne que la location des emplacements ; les ventes sont 100 % aux exposants. Ne jamais laisser entendre l'inverse.
- Pièce d'identité : saisie des infos (type, n°, date, autorité) + présentation le jour J, pas de copie.
- HelloAsso : billetterie, 1 billet = 1 emplacement, un tarif par longueur (« Emplacement extérieur – 4 m »), 1 billet max par commande.
- Page discrète tant que l'utilisateur n'a pas décidé : aucune mention ailleurs sur le site.
- Textes en français, sans jargon (éditrices non techniques).
- Git : pousser avec la clé id_ed25519 / alias `github-perso` (si l'alias ne résout pas :
  `GIT_SSH_COMMAND="ssh -F $HOME/.ssh/config" git push origin main`). Jamais id_rsa ni clés pro.

## Questions ouvertes
- Date limite d'inscription.
- Ordre exact du chèque (« Sou des écoles de Boëge » ? « Sou de l'École Publique » ? « Sou des écoles publiques » ?).
- Remboursement de la différence (2 €/m) si un exposant intérieur est placé dehors ?
- Mètres disponibles en intérieur et longueurs proposées (pour les quotas HelloAsso).
- Buvette tenue par le Sou ?
