Machine : Y0009443
2026-12-08

# Passation — site du Sou de Boëge (lesoudeboege.fr)

## Objectifs en cours
1. **Distribution des colis dessins d'école** : vendredi 11 décembre 2026, 16h–18h, devant l'école (fait, à nettoyer après).
2. **Vide-grenier** : samedi 1er mai 2027, 9h–17h, école élémentaire. Page `/vide-grenier`, HelloAsso, PDF.

## Fait — colis dessins d'école (contenu Sanity uniquement, pas de code sauf l'illustration)
- Article `article-distribution-colis-dessins-2026` (/actualites/distribution-colis-dessins-ecole-2026) :
  horaires, petit verre offert, colis restants remis en classe la semaine suivante, section « On a besoin de vous ! »
  (volontaires surtout 16h–16h30, lien + QR code du groupe WhatsApp du Sou), nouvelle illustration craie.
- Illustration dessinée dans `scripts/illustrations/illustrations.html` (`#colis`), rendue en PNG 1200×800.
- Vin chaud / thé / chocolat chaud / popcorn retirés partout (abandonnés : trop de logistique). Articles corrigés :
  boutique, opération dessins (tirelire conservée), calendrier 2026-2027. Événement `ev-2026-12-11` renommé, 16h–18h.
- Paramètres : bandeau « Distribution des colis… » (ton « bonne nouvelle ») ; rendez-vous de l'accueil = `ev-2026-12-11`.
- Message WhatsApp rédigé (avec lien vers l'article et appel aux volontaires), donné à l'utilisateur.

## Fait — vide-grenier
- Schéma `videGrenier` (document unique), page `src/pages/vide-grenier.astro` (tarifs 5 €/m ext., 7 €/m int.,
  widget HelloAsso, règlement 11 articles, FAQ). Date/lieu lus depuis l'événement `ev-2027-05-01`.
- Page **discrète** (`dansMenu` faux) : pas de lien menu, `noindex`, hors sitemap. En ligne et vérifiée.
- PDF bulletin + règlement : `scripts/vide-grenier/*.mjs`. Bulletin pas encore déposé dans le Studio.

## État actuel
- Site en ligne et à jour ; dernier déploiement OK. `astro build` passe ; `astro check` KO avec TypeScript 7 (connu).
- Pas de tests automatisés. Plusieurs écritures Sanity d'affilée → runs annulés (concurrency), seul le dernier compte.

## Outils
- Playwright hors projet : `PW=<…>/playwright/index.js EXE=<chromium> node scripts/vide-grenier/bulletin-pdf.mjs`.
- Illustrations : capture de l'élément `<svg id=…>` avec Playwright, puis envoi dans Sanity.
- Écriture Sanity par script : `SANITY_WRITE_TOKEN` dans `.env` (jamais commité).

## Prochaines étapes
1. **Après le 11 décembre** : décocher le bandeau (Paramètres), changer le rendez-vous de l'accueil.
2. Vide-grenier : saisir la date limite, régénérer les PDF, recommiter ; déposer le bulletin dans le Studio.
3. Adapter page + bulletin aux longueurs prédéfinies HelloAsso (2, 3, 4 m…) quand les tarifs sont fixés.
4. Rappeler de mettre sur HelloAsso le règlement à 11 articles et le texte de description corrigé.
5. Le jour de l'annonce : cocher « Rendre la page visible de tous » (vide-grenier).

## Décisions et préférences
- Vide-grenier : pas d'espèces ; le Sou ne gagne que la location des emplacements (ventes 100 % aux exposants) ;
  pièce d'identité = saisie des infos + présentation le jour J ; HelloAsso billetterie, 1 billet = 1 emplacement.
- Page vide-grenier discrète tant que l'utilisateur n'a pas décidé : aucune mention ailleurs.
- Textes en français, sans jargon (éditrices non techniques). Illustrations : style craie sur ardoise.
- Git : clé id_ed25519, remote `git@github-perso:KevinPesenti/lesou.git` (il a été retrouvé sur github.com : le remettre).
  Push : `GIT_SSH_COMMAND="ssh -F $HOME/.ssh/config" git push origin main`. Jamais id_rsa ni clés pro.

## Questions ouvertes
- Groupe WhatsApp désormais public sur le site : approbation des nouveaux membres à activer ? Tirelire toujours prévue ?
- Vide-grenier : date limite ; ordre exact du chèque ; remboursement de la différence int./ext. ;
  mètres en intérieur et longueurs proposées ; buvette tenue par le Sou ?
