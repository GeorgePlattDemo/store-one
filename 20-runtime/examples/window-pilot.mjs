// Rebuild with Node from 20-runtime. Only the clock fields are omitted.
import { SpecialtyManufacturerAdapter } from '../adapters/specialty-manufacturer-adapter.mjs';
import { SystemStoreConsumer } from '../system/store-consumer.mjs';
import { pathToFileURL } from 'node:url';

const storeId = 'store-one-specialty-provia-sandbox';
const triple = 'PV-SB-OPT-TRIPLE';

export async function buildPilot() {
  const consumer = new SystemStoreConsumer().registerStore(storeId, new SpecialtyManufacturerAdapter());
  const units = ['003', '007', '014'].map(id => ({ unitId: 'U-' + id, openingId: 'W-' + id }));
  const scenarios = [];
  for (const [revisionId, count, upgraded] of [['r1', 3, 3], ['mixed', 3, 2], ['r2', 2, 2]]) {
    const job = {
      jobId: 'home-1-windows', revisionId, purpose: 'budget',
      sku: 'PV-SB-WIN-DH-ENDURE', method: 'insert', qty: count,
      units: units.slice(0, count),
      optionSkus: [triple], optionUnits: { [triple]: units.slice(0, upgraded).map(u => u.unitId) },
      services: revisionId === 'r2' ? ['STANDARD_INSTALL_WINDOW'] : ['STANDARD_INSTALL_WINDOW', 'FIELD_MEASURE'],
    };
    const reply = await consumer.askOne(storeId, job);
    const { evaluatedAt, ...answer } = reply.answer;
    scenarios.push({ job, storeId: reply.storeId, answer });
  }
  return { schema: 'home-1-window-pilot-v1', scenarios };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  console.log(JSON.stringify(await buildPilot(), null, 2));
}
