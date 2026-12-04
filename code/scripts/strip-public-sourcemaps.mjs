import { readdir, rm, readFile } from 'node:fs/promises';

const root = 'dist';
const maps = [];
async function walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = dir + '/' + entry.name;
    if (entry.isDirectory()) await walk(full);
    else if (entry.isFile() && entry.name.endsWith('.map')) {
      maps.push(full);
    }
  }
}
await walk(root);
if (maps.length === 0) {
  throw new Error('Nenhum sourcemap diagnóstico foi gerado para remoção.');
}
for (const path of maps) {
  await rm(path);
}

const assets = [];
async function collect(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = dir + '/' + entry.name;
    if (entry.isDirectory()) await collect(full);
    else if (entry.isFile() && /\\.(?:m?js|css)$/i.test(entry.name)) assets.push(full);
  }
}
await collect(root + '/assets');
for (const path of assets) {
  const text = await readFile(path, 'utf8');
  if (/sourceMappingURL\\s*=/.test(text)) {
    throw new Error('Referência pública a sourcemap encontrada em ' + path);
  }
}
console.log(
  `Removidos ${maps.length} sourcemaps do artefato público; referências públicas ausentes.`,
);
