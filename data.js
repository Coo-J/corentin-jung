// Tout le contenu du site est ici. Remplace les valeurs provisoires par les tiennes.
export const site = {
  name: 'Corentin Jung',
  title: { fr: 'Infographiste, photographe, chargé de marketing', en: 'Graphic designer, photographer, marketing officer' },
  location: 'Melun, Île-de-France',
  email: 'jungcorenti@gmail.com',
  photo: 'assets/photo.jpg', // portrait du miroir (si absent : silhouette provisoire)
  about: {
    fr: "Infographiste et photographe basé à Melun. Diplômé d'un master Arts et Technologies de l'Image à l'Université Paris 8, je travaille la 3D, le graphisme et l'image générée par IA, du studio d'animation (Ellipse Animation) à la communication d'entreprise (La Protection Incendie).",
    en: 'Graphic designer and photographer based in Melun, France. With a master’s degree in Arts and Image Technologies from Université Paris 8, I work across 3D, graphic design and AI-generated imagery, from animation studios (Ellipse Animation) to corporate communication (La Protection Incendie).',
  },
  socials: [
    { label: 'LinkedIn', url: 'https://www.linkedin.com/in/corentin-jung' },
    { label: 'ArtStation', url: 'https://www.artstation.com/corentinj' },
    { label: 'Instagram', url: 'https://www.instagram.com/not_co.j/' },
  ],
  experience: [
    { period: { fr: 'Avr. 2025 – aujourd’hui', en: 'Apr 2025 – present' }, org: 'La Protection Incendie',
      role: { fr: 'Infographiste, chargé marketing, photographe', en: 'Graphic designer, marketing officer, photographer' } },
    { period: { fr: 'Juin 2023 – sept. 2024', en: 'Jun 2023 – Sep 2024' }, org: 'Ellipse Animation · Paris',
      role: { fr: 'Infographiste junior (Scatter)', en: 'Junior CG artist (Scatter)' } },
    { period: { fr: 'Juil. – août 2022', en: 'Jul – Aug 2022' }, org: 'Light In Chaos',
      role: { fr: 'Infographiste 3D', en: '3D artist' } },
    { period: { fr: 'Juil. – août 2021', en: 'Jul – Aug 2021' }, org: 'DICEN-IDF · Aubervilliers',
      role: { fr: 'Développement web et infographie 3D', en: 'Web development and 3D graphics' } },
  ],
  education: [
    { period: '2022 – 2024', org: 'Université Paris 8',
      role: { fr: 'Master Arts et Technologies de l’Image', en: 'Master’s in Arts and Image Technologies' } },
    { period: '2021 – 2022', org: 'Université Paris 8',
      role: { fr: 'Licence Arts et Technologies de l’Image (ATI)', en: 'Bachelor’s in Arts and Image Technologies (ATI)' } },
    { period: '2018 – 2021', org: 'Université Gustave Eiffel',
      role: { fr: 'Licence Études visuelles, médias et arts numériques', en: 'Bachelor’s in Visual Studies, Media and Digital Arts' } },
    { period: '2017 – 2018', org: 'Lycée André Malraux',
      role: { fr: 'Mise à niveau en arts appliqués', en: 'Applied arts foundation year' } },
  ],
};

// Les projets viennent des dossiers assets/<id>/<projet>/ (voir scan.mjs) :
// nom du dossier = titre, images = galerie (la 1re = vignette), .glb = modèle 3D,
// fr.txt / en.txt = description. Sans image : visuels provisoires.
import projects from './projects.js';

// Ajouter une catégorie = un dossier assets/<id>/ + un objet ici (un éclat du miroir de plus).
// Option `cover: 'assets/3d/phare.jpg'` = image sur l'éclat ; par défaut, la vignette du 1er projet.
export const categories = [
  { id: '3d', title: { fr: '3D', en: '3D' } },
  { id: 'graphisme', title: { fr: 'Graphisme', en: 'Graphic design' }, cover: 'assets/graphisme/Logo%20Challenge%20Avril%202026/00a-resume.webp' },
  { id: 'ia', title: { fr: 'IA', en: 'AI' } },
].map(c => ({ ...c, projects: projects[c.id] ?? [] }));
