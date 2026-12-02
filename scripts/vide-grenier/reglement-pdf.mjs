/**
 * Règlement du vide-grenier en PDF (une page A4), à partir du document « Vide-grenier » de Sanity.
 * Usage : PW=<chemin vers playwright/index.js> [EXE=<chromium>] [APERCU=<dossier>] node scripts/vide-grenier/reglement-pdf.mjs
 * Sortie : scripts/vide-grenier/reglement-vide-grenier-<année>.pdf
 */
import { resolve } from 'node:path';
import { chargerVideGrenier, CSS, CSS_REGLEMENT, entete, pied, reglement, euros, ici, rendrePdf } from './commun.mjs';

const d = await chargerVideGrenier();
const { vg } = d;

const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><style>${CSS}${CSS_REGLEMENT}
.bref { display: grid; grid-template-columns: repeat(3, 1fr); gap: 3.5mm; margin-bottom: 7mm; }
.bref div { background: #fff; border: 1px solid #e6ddcb; border-top: 1.4mm solid var(--c); border-radius: 3mm; padding: 3mm 3.5mm; }
.bref b { display: block; font-family: Fredoka; font-weight: 600; font-size: 10.5pt; color: #2e4a42; margin-bottom: .6mm; }
.bref span { font-size: 9pt; color: #5a665f; line-height: 1.35; display: block; }
</style></head><body>
<section class="page">
  ${entete({ titre: 'Règlement du vide-grenier', ...d })}
  <main>
    <section class="bref">
      <div style="--c:#f08a3e"><b>Emplacements</b><span>${euros(vg.tarifExterieur)} le mètre en extérieur, ${euros(vg.tarifInterieur)} en intérieur (places limitées)</span></div>
      <div style="--c:#6db36b"><b>Installation</b><span>De 7h à 9h, par l’arrière de l’école, côté cour</span></div>
      <div style="--c:#4f9bd9"><b>Paiement</b><span>Par carte en ligne ou par chèque. Espèces non acceptées</span></div>
    </section>
    <h2>Les ${vg.reglement.length} articles</h2>
    ${reglement(vg)}
    <p class="accord">En réservant un emplacement, l’exposant accepte le présent règlement.</p>
  </main>
  ${pied()}
</section>
</body></html>`;

await rendrePdf({ html, sortie: resolve(ici, `reglement-vide-grenier-${d.annee}.pdf`), apercu: process.env.APERCU });
