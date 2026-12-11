/**
 * Réservations des emplacements du vide-grenier (plan public + /gestion-vide-grenier).
 * Hors ligne tant que la base D1 n'existe pas sur le compte Cloudflare du site
 * (voir wrangler.jsonc) : passer à true en même temps qu'on réactive le Worker.
 * En développement local (astro dev), tout reste toujours visible.
 */
export const RESERVATIONS_EN_LIGNE = false;
export const reservationsActives = () => RESERVATIONS_EN_LIGNE || import.meta.env.DEV;
