// Read-only process boundary for a pinned integration check.
// User-1 spawns this file. It does not import User-1.
import { estimate } from '../../14-manufacturing-core/estimate.mjs';
import Store from '../adapters/store-one-adapter.mjs';

const chunks = [];
for await (const chunk of process.stdin) chunks.push(chunk);
const body = JSON.parse(Buffer.concat(chunks).toString() || '{}');
const op = process.argv[2];
if (op === 'estimate') {
  const edition = body.edition;
  process.stdout.write(JSON.stringify(edition ? estimate(body.definition, edition) : estimate(body.definition)));
} else if (op === 'pins') {
  const store = new Store({ selectStock: body.selectStock === true });
  process.stdout.write(JSON.stringify(await store.getPins()));
} else if (op === 'line') {
  const store = new Store({ selectStock: body.selectStock === true });
  const row = store.catalog.items.find((item) => item.sku === body.sku) || null;
  const stock = row ? store.stockDoc.stock[row.sku] : null;
  process.stdout.write(JSON.stringify({
    sku: row?.sku ?? null,
    offered: row?.offered ?? null,
    materialFamily: row?.materialFamily ?? null,
    unitPriceUsd: row?.unitPriceUsd ?? null,
    onHand: stock?.onHand ?? null,
    lengthIn: row?.lengthIn ?? null,
  }));
} else if (op === 'evaluate') {
  const store = new Store({ selectStock: body.selectStock === true });
  process.stdout.write(JSON.stringify(await store.evaluate(body.job)));
} else {
  process.stderr.write('Unknown replay op\n');
  process.exit(2);
}
