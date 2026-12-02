/**
 * Bulletin d'inscription exposant du vide-grenier (deux pages A4 : fiche au recto, règlement au verso),
 * à partir du document « Vide-grenier » de Sanity. Fond blanc pour être imprimé chez soi.
 * Usage : PW=<chemin vers playwright/index.js> [EXE=<chromium>] [APERCU=<dossier>] node scripts/vide-grenier/bulletin-pdf.mjs
 * Sortie : scripts/vide-grenier/bulletin-inscription-vide-grenier-<année>.pdf
 */
import { resolve } from 'node:path';
import { chargerVideGrenier, CSS, CSS_REGLEMENT, entete, pied, reglement, esc, euros, ici, rendrePdf } from './commun.mjs';

const d = await chargerVideGrenier();
const { vg } = d;
const ordre = vg.ordreCheque ?? 'Sou des écoles de Boëge';
const adresse = (vg.adresseEnvoi ?? '').split('\n').map(esc).join('<br>');

const champ = (libelle, classe = '') => `<label class="champ ${classe}"><span>${libelle}</span><i></i></label>`;
const case_ = (libelle) => `<span class="case"><b></b>${libelle}</span>`;

const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><style>${CSS}${CSS_REGLEMENT}
body { font-size: 9.8pt; line-height: 1.4; }
main { padding-top: 3.5mm; }
.page--clair .entete { padding: 5mm 16mm 3mm; gap: 5mm; }
.page--clair .entete img { width: 17mm; height: 17mm; }
.page--clair h1 { font-size: 21pt; margin: 0.5mm 0 1mm; }
.page--clair .date { font-size: 15pt; }
.chapo { font-size: 9pt; color: #5a665f; margin-bottom: 2.5mm; }
.chapo strong { white-space: nowrap; }
.chapo strong { color: #24302c; }
.bloc { margin-bottom: 3.2mm; }
.bloc h2 { display: flex; align-items: center; gap: 2.5mm; font-size: 12.5pt; margin-bottom: 1.5mm; }
.bloc h2 em { font-style: normal; display: grid; place-items: center; width: 6mm; height: 6mm; border-radius: 50%; background: var(--c); color: #fff; font-size: 9.5pt; }
.bloc h2 small { font-family: Hanken; font-weight: 400; font-size: 8.6pt; color: #5a665f; }
.grille { display: grid; grid-template-columns: 1fr 1fr; gap: 2.2mm 7mm; }
.pleine { grid-column: 1 / -1; }
.champ { display: flex; align-items: flex-end; gap: 2mm; font-weight: 600; white-space: nowrap; }
.champ i { flex: 1; border-bottom: 0.3mm dotted #5a665f; height: 5mm; }
.case { display: inline-flex; align-items: center; gap: 1.8mm; margin-right: 6mm; }
.case b { width: 3.6mm; height: 3.6mm; border: 0.35mm solid #24302c; border-radius: 0.7mm; flex: none; }
.ligne-cases { margin-bottom: 1.8mm; }
table { width: 100%; border-collapse: collapse; }
td { padding: 1.3mm 2.5mm; border-bottom: 0.3mm solid #e6ddcb; vertical-align: bottom; }
td.prix { color: #5a665f; white-space: nowrap; }
td.blanc { width: 24mm; }
td.blanc i, td.total i { display: block; border-bottom: 0.3mm dotted #5a665f; height: 5mm; }
tr.total td { border-bottom: 0; font-weight: 700; font-family: Fredoka; font-size: 11pt; color: #2e4a42; }
.note { font-size: 8.8pt; color: #5a665f; margin-top: 1.5mm; }
.attestation { border: 0.35mm solid #2e4a42; border-radius: 3mm; padding: 2.5mm 4mm; }
.attestation ul { margin: 1mm 0 1.5mm 5mm; padding: 0; }
.attestation li { margin-bottom: 0.2mm; }
.signer { display: grid; grid-template-columns: 1fr 1fr 1.25fr; gap: 6mm; align-items: end; margin-top: 1mm; }
.signature { border: 0.3mm dashed #5a665f; border-radius: 2mm; height: 14mm; padding: 1.2mm 2mm; font-size: 8.4pt; color: #5a665f; }
.envoi { display: grid; grid-template-columns: 1.35fr 1fr; gap: 5mm; background: #f6f1e6; border-radius: 3mm; padding: 2.8mm 4.5mm; }
.envoi ul { list-style: none; padding: 0; display: grid; gap: 1mm; }
.envoi li::before { content: '✓'; color: #4c9a4a; font-weight: 700; margin-right: 2mm; }
.envoi address { font-style: normal; font-weight: 600; border-left: 0.8mm solid #2e4a42; padding-left: 3mm; }
.envoi .titre { font-family: Fredoka; font-weight: 600; color: #2e4a42; margin-bottom: 1.2mm; }
.rappel { display: grid; grid-template-columns: repeat(3, 1fr); gap: 3.5mm; margin-bottom: 6mm; }
.rappel div { border: 1px solid #e6ddcb; border-top: 1.4mm solid var(--c); border-radius: 3mm; padding: 2.5mm 3.5mm; font-size: 9pt; color: #5a665f; }
.rappel b { display: block; font-family: Fredoka; font-weight: 600; font-size: 10.5pt; color: #2e4a42; }
</style></head><body>

<section class="page page--clair">
  ${entete({ titre: 'Bulletin d’inscription exposant', ...d })}
  <main>
    <p class="chapo">
      À remplir en majuscules, un bulletin par exposant.${d.limite ? ` <strong>À renvoyer avant le ${esc(d.limite)}.</strong>` : ''}
      Plus rapide : inscription et paiement par carte sur <strong>lesoudeboege.fr/vide-grenier</strong>
    </p>

    <section class="bloc" style="--c:#e0533f">
      <h2><em>1</em> Vos coordonnées</h2>
      <div class="grille">
        ${champ('Nom')}${champ('Prénom')}
        ${champ('Adresse', 'pleine')}
        ${champ('Code postal')}${champ('Ville')}
        ${champ('Téléphone')}${champ('E-mail')}
      </div>
    </section>

    <section class="bloc" style="--c:#f08a3e">
      <h2><em>2</em> Votre pièce d’identité <small>pour le registre des exposants, obligatoire. Pièce à présenter le jour J</small></h2>
      <p class="ligne-cases">${case_('Carte d’identité')}${case_('Passeport')}${case_('Permis de conduire')}</p>
      <div class="grille">
        ${champ('Numéro', 'pleine')}
        ${champ('Délivrée le')}${champ('Par (préfecture, mairie…)')}
      </div>
    </section>

    <section class="bloc" style="--c:#e2b22f">
      <h2><em>3</em> Votre emplacement <small>longueur d’étalage, en mètres</small></h2>
      <table>
        <tr><td>En extérieur, sur le parking et dans la cour</td><td class="blanc"><i></i></td><td class="prix">mètres × ${euros(vg.tarifExterieur)} =</td><td class="blanc"><i></i></td><td>€</td></tr>
        <tr><td>En intérieur <span class="prix">(places limitées, dans l’ordre des inscriptions)</span></td><td class="blanc"><i></i></td><td class="prix">mètres × ${euros(vg.tarifInterieur)} =</td><td class="blanc"><i></i></td><td>€</td></tr>
        <tr class="total"><td colspan="3" style="text-align:right">Total à régler</td><td class="total"><i></i></td><td>€</td></tr>
      </table>
      <p class="note">S’il n’y a plus de place en intérieur : ${case_('je suis placé(e) en extérieur')}${case_('j’annule et je suis remboursé(e)')}</p>
    </section>

    <section class="bloc" style="--c:#6db36b">
      <h2><em>4</em> Attestation sur l’honneur</h2>
      <div class="attestation">
        <p>Je soussigné(e), exposant particulier, déclare sur l’honneur :</p>
        <ul>
          <li>ne pas être inscrit(e) au registre du commerce et des sociétés ;</li>
          <li>ne vendre que des objets personnels et usagés (article L310-2 du Code de commerce) ;</li>
          <li>ne pas avoir participé à deux autres manifestations de même nature au cours de l’année civile (article R321-9 du Code pénal) ;</li>
          <li>avoir lu le règlement du vide-grenier, au verso, et l’accepter.</li>
        </ul>
        <div class="signer">
          ${champ('Fait à')}${champ('Le')}
          <div class="signature">Signature</div>
        </div>
      </div>
    </section>

    <section class="bloc" style="--c:#4f9bd9">
      <h2><em>5</em> À renvoyer</h2>
      <div class="envoi">
        <div>
          <ul>
            <li>ce bulletin rempli et signé</li>
            <li>un chèque à l’ordre du <strong>${esc(ordre)}</strong></li>
          </ul>
          <p class="note">Les espèces ne sont pas acceptées.</p>
        </div>
        <div>
          <p class="titre">Par courrier à</p>
          <address>${adresse}</address>
        </div>
      </div>
    </section>
  </main>
  ${pied()}
</section>

<section class="page page--clair">
  ${entete({ titre: 'Règlement du vide-grenier', ...d })}
  <main>
    <section class="rappel">
      <div style="--c:#f08a3e"><b>Installation</b>De 7h à 9h, par l’arrière de l’école, côté cour</div>
      <div style="--c:#6db36b"><b>Ouverture au public</b>De 9h à 17h, entrée gratuite</div>
      <div style="--c:#4f9bd9"><b>À apporter</b>Pièce d’identité, tables, auvent, sacs poubelle</div>
    </section>
    ${reglement(vg)}
    <p class="accord">En réservant un emplacement, l’exposant accepte le présent règlement.</p>
  </main>
  ${pied()}
</section>
</body></html>`;

await rendrePdf({ html, sortie: resolve(ici, `bulletin-inscription-vide-grenier-${d.annee}.pdf`), apercu: process.env.APERCU });
