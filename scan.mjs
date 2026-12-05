// GitHub Pages ne sait pas lister un dossier : ce script lit assets/<catégorie>/<projet>/
// et écrit projects.js. À relancer après chaque ajout ou renommage : node scan.mjs
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';

const IMG = /\.(jpe?g|png|webp|gif|avif)$/i;
const MODEL = /\.(glb|gltf)$/i;
const VIDEO = /\.(mp4|webm)$/i;
const coll = new Intl.Collator('fr', { numeric: true }).compare; // "Projet 10" après "Projet 9"
const noExt = f => f.replace(/\.[^./]+$/, '');
const sort = (a, b) => coll(noExt(a), noExt(b)); // sans l'extension : "ALL.webp" avant "ALL_Wireframe.webp"
const dirs = p => readdirSync(p, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name).sort(sort);
const url = (...parts) => parts.map(encodeURIComponent).join('/'); // espaces, accents, #
const text = f => (existsSync(f) ? readFileSync(f, 'utf8').trim() : '');

const out = {};
for (const cat of dirs('assets')) {
  out[cat] = dirs(`assets/${cat}`).map(name => {
    const dir = `assets/${cat}/${name}`;
    // Sous-dossiers compris (ex. Orga/mobile/01.png), triés par chemin.
    const files = readdirSync(dir, { recursive: true }).map(f => f.replaceAll('\\', '/')).sort(sort);
    // thumb.* à la racine du projet = vignette dédiée (petite, recadrée), absente de la galerie
    const isThumb = f => /^thumb\.\w+$/i.test(f);
    const toUrl = f => url('assets', cat, name, ...f.split('/'));
    const images = files.filter(f => IMG.test(f) && !isThumb(f)).map(toUrl);
    const thumbFile = files.find(isThumb);
    const model = files.find(f => MODEL.test(f));
    const fr = text(`${dir}/fr.txt`);
    return {
      title: name.replace(/^\d+\s*[-_.]\s*/, ''), // "01 - Robot" → "Robot" (préfixe = ordre)
      desc: { fr, en: text(`${dir}/en.txt`) || fr },
      // infos.txt / infos.en.txt : une ligne courte affichée sous le nom sur la carte (type, année, outils…)
      infos: { fr: text(`${dir}/infos.txt`), en: text(`${dir}/infos.en.txt`) || text(`${dir}/infos.txt`) },
      thumb: thumbFile ? toUrl(thumbFile) : images[0] ?? '',
      images,
      videos: files.filter(f => VIDEO.test(f)).map(f => url('assets', cat, name, ...f.split('/'))),
      model: model ? url('assets', cat, name, ...model.split('/')) : '',
    };
  });
}

writeFileSync('projects.js', `// Généré par scan.mjs, ne pas modifier à la main.\nexport default ${JSON.stringify(out, null, 2)};\n`);
console.log(Object.entries(out).map(([c, p]) => `${c} : ${p.length} projet(s)`).join('\n'));
