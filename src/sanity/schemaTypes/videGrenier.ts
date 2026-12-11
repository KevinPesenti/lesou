import { defineField, defineType } from 'sanity';

/**
 * Le vide-grenier du Sou : un document unique qui alimente la page /vide-grenier.
 * La date, les horaires et le lieu viennent de l'événement de l'agenda choisi ici,
 * pour n'avoir à les saisir qu'une fois.
 */
export const videGrenier = defineType({
  name: 'videGrenier',
  title: 'Vide-grenier',
  type: 'document',
  groups: [
    { name: 'general', title: 'Général', default: true },
    { name: 'inscription', title: 'Inscription' },
    { name: 'journee', title: 'La journée' },
    { name: 'reglement', title: 'Règlement et questions' },
  ],
  fields: [
    defineField({
      name: 'publie',
      title: 'Afficher la page sur le site',
      description: 'Décocher pour retirer la page et le lien du menu (par exemple une fois l’édition passée).',
      type: 'boolean',
      initialValue: true,
      group: 'general',
    }),
    defineField({
      name: 'dansMenu',
      title: 'Rendre la page visible de tous',
      description: 'Décoché : la page est « discrète ». Elle reste accessible à qui a le lien /vide-grenier, mais n’apparaît ni dans le menu, ni dans le plan du site, ni dans les moteurs de recherche. Cocher pour l’annoncer à tout le monde.',
      type: 'boolean',
      initialValue: false,
      group: 'general',
    }),
    defineField({
      name: 'evenement',
      title: 'Événement de l’agenda',
      description: 'La date, les horaires (début et fin) et le lieu sont repris de cet événement.',
      type: 'reference',
      to: [{ type: 'evenement' }],
      validation: (r) => r.required(),
      group: 'general',
    }),
    defineField({
      name: 'adresse',
      title: 'Adresse précise',
      type: 'string',
      placeholder: '46 rue de la Menoge, 74420 Boëge',
      group: 'general',
    }),
    defineField({
      name: 'accroche',
      title: 'Phrase d’accroche',
      type: 'string',
      initialValue: 'On vide les greniers, on remplit la caisse des projets d’école.',
      group: 'general',
    }),
    defineField({ name: 'texte', title: 'Texte de présentation', type: 'text', rows: 4, group: 'general' }),
    defineField({
      name: 'visiteurs',
      title: 'Infos pour les visiteurs',
      description: 'Une ligne par info : « Entrée gratuite », « Buvette et restauration sur place »…',
      type: 'array',
      of: [{ type: 'string' }],
      group: 'general',
    }),
    defineField({
      name: 'annonceExterne',
      title: 'Annonce sur vide-greniers.org (URL)',
      type: 'url',
      group: 'general',
    }),

    defineField({ name: 'exposantsMax', title: 'Nombre maximum d’exposants', type: 'number', initialValue: 80, group: 'inscription' }),
    defineField({ name: 'tarifExterieur', title: 'Prix du mètre en extérieur (€)', type: 'number', initialValue: 5, group: 'inscription' }),
    defineField({ name: 'tarifInterieur', title: 'Prix du mètre en intérieur (€)', type: 'number', initialValue: 7, group: 'inscription' }),
    defineField({
      name: 'noteInterieur',
      title: 'Précision sur l’intérieur',
      type: 'text',
      rows: 2,
      group: 'inscription',
    }),
    defineField({
      name: 'afficherPlan',
      title: 'Afficher le plan des emplacements',
      description: 'Montre sur la page le plan des mètres, avec ceux encore libres en temps réel. Les réservations se gèrent sur /gestion-vide-grenier.',
      type: 'boolean',
      initialValue: false,
      group: 'inscription',
    }),
    defineField({
      name: 'textePlan',
      title: 'Texte sous le titre du plan',
      type: 'text',
      rows: 3,
      initialValue: 'En vert les mètres libres dehors, en bleu ceux du hall. Repérez ceux qui vous plaisent (par exemple « C3, mètres 4 à 6 ») et indiquez-les lors de votre inscription : nous vous les réservons dans l’ordre d’arrivée des inscriptions.',
      group: 'inscription',
    }),
    defineField({
      name: 'dateLimite',
      title: 'Date limite d’inscription',
      description: 'Laisser vide tant qu’elle n’est pas fixée : la page affiche « bientôt dévoilée ».',
      type: 'date',
      options: { dateFormat: 'DD/MM/YYYY' },
      group: 'inscription',
    }),
    defineField({
      name: 'helloasso',
      title: 'Inscription en ligne (lien HelloAsso)',
      description: 'Tant que ce champ est vide, la page annonce que l’inscription en ligne ouvre bientôt.',
      type: 'url',
      group: 'inscription',
    }),
    defineField({
      name: 'bulletin',
      title: 'Bulletin d’inscription papier (PDF)',
      type: 'file',
      options: { accept: 'application/pdf' },
      group: 'inscription',
    }),
    defineField({
      name: 'ordreCheque',
      title: 'Ordre du chèque',
      type: 'string',
      initialValue: 'Sou des écoles de Boëge',
      group: 'inscription',
    }),
    defineField({
      name: 'adresseEnvoi',
      title: 'Adresse d’envoi du dossier papier',
      type: 'text',
      rows: 3,
      group: 'inscription',
    }),

    defineField({
      name: 'deroule',
      title: 'Déroulé de la journée',
      type: 'array',
      group: 'journee',
      of: [
        {
          type: 'object',
          name: 'etape',
          fields: [
            { name: 'heure', title: 'Heure', type: 'string', placeholder: '7h – 9h' },
            { name: 'titre', title: 'Titre', type: 'string' },
            { name: 'texte', title: 'Détail', type: 'text', rows: 2 },
          ],
          preview: { select: { title: 'titre', subtitle: 'heure' } },
        },
      ],
    }),
    defineField({
      name: 'aPrevoir',
      title: 'À prévoir par les exposants',
      description: 'Une ligne par élément.',
      type: 'array',
      of: [{ type: 'string' }],
      group: 'journee',
    }),

    defineField({
      name: 'reglement',
      title: 'Règlement',
      description: 'Un article par ligne, dans l’ordre.',
      type: 'array',
      of: [{ type: 'text', rows: 2 }],
      group: 'reglement',
    }),
    defineField({
      name: 'questions',
      title: 'Questions fréquentes',
      type: 'array',
      group: 'reglement',
      of: [
        {
          type: 'object',
          name: 'qr',
          fields: [
            { name: 'question', title: 'Question', type: 'string', validation: (r) => r.required() },
            { name: 'reponse', title: 'Réponse', type: 'text', rows: 3, validation: (r) => r.required() },
          ],
          preview: { select: { title: 'question', subtitle: 'reponse' } },
        },
      ],
    }),
  ],
  preview: { prepare: () => ({ title: 'Vide-grenier' }) },
});
