-- Réservations du vide-grenier (base D1 « lesou-vide-grenier »)

-- Une réservation = un exposant et ses mètres
CREATE TABLE reservations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  jeton TEXT NOT NULL UNIQUE,                        -- identifiant aléatoire, sert à relier les mètres à la création
  nom TEXT NOT NULL,
  prenom TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  telephone TEXT NOT NULL DEFAULT '',
  adresse TEXT NOT NULL DEFAULT '',
  montant_centimes INTEGER NOT NULL DEFAULT 0,
  mode_paiement TEXT NOT NULL DEFAULT 'cheque',      -- cheque | helloasso | especes | virement | gratuit
  paye INTEGER NOT NULL DEFAULT 0,                   -- 1 = paiement reçu
  source TEXT NOT NULL DEFAULT 'manuel',             -- manuel | en_ligne
  note TEXT NOT NULL DEFAULT '',
  cree_le TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  maj_le TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

-- Qui occupe quel mètre. La clé primaire sur metre empêche toute double réservation.
CREATE TABLE occupations (
  metre TEXT PRIMARY KEY,                            -- identifiant du plan, ex. C3-12
  reservation_id INTEGER REFERENCES reservations(id) ON DELETE CASCADE,
  bloque TEXT                                        -- motif si le mètre est bloqué (passage, buvette…)
);
CREATE INDEX occupations_reservation ON occupations(reservation_id);
