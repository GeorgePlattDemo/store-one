// Optional, disposable service artifact. Requires the complete repository as build context.
// Never regenerate a working yard catalog or overwrite an existing directory.
import { cpSync, mkdirSync, accessSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';

if (process.argv.length !== 3) throw Error('Supply an unused artifact directory');
const root = fileURLToPath(new URL('../../', import.meta.url));
const output = resolve(process.argv[2]);
const paths = [
  '09-inventory/stock.csv', '09-inventory/select.json', '09-inventory/offering-attributes.json',
  '14-manufacturing-core/catalog.mjs', '14-manufacturing-core/core.mjs', '14-manufacturing-core/model-prices.json',
  '14-manufacturing-core/estimate.mjs', '17-panel-saw/panels.mjs', '18-accuracy-and-inspection/inspect.mjs',
  '19-manufacturing-economics/reconcile.mjs',
  ...['adapters','contracts','data/specialty','data/manufacturing-bridge.json',
    'data/price-seeds.json','data/generation-rules.json','lib','system','scripts/generate-catalog.mjs',
    'scripts/pad-catalog.mjs'].map(p => '20-runtime/' + p),
];
for (const path of paths) accessSync(join(root,path));
mkdirSync(output);
try {
  for (const path of paths) cpSync(join(root,path),join(output,path),{recursive:true});
  const cwd = join(output,'20-runtime');
  for (const script of ['generate-catalog','pad-catalog'])
    execFileSync(process.execPath,['scripts/'+script+'.mjs'],{cwd,stdio:'inherit'});
  execFileSync(process.execPath,['--input-type=module','-e',
    "import { checkWood } from './system/wood-http.mjs'; checkWood('select'); checkWood('cut-only');"],
    {cwd,stdio:'inherit'});
} catch (error) {
  rmSync(output,{recursive:true,force:true});
  throw error;
}
