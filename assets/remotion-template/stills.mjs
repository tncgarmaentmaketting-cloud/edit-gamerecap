// QC stills: node stills.mjs <CompId> <sec> [<sec> ...]  -> ../qc/rem/<Comp>_<sec>.png (half size, on grey for Overlay)
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import fs from 'node:fs';
import path from 'node:path';

const [id, ...ts] = process.argv.slice(2);
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts'), publicDir: path.resolve('public')});
const composition = await selectComposition({serveUrl, id});
fs.mkdirSync(path.resolve('../qc/rem'), {recursive: true});
for (const t of ts.map(Number)) {
  const frame = Math.min(composition.durationInFrames - 1, Math.round(t * 30));
  const output = path.resolve(`../qc/rem/${id}_${t.toFixed(2)}.png`);
  await renderStill({serveUrl, composition, frame, output, scale: 0.5, imageFormat: 'png'});
  console.log('ok', id, t);
}
