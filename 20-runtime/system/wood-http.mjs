// Private read-only transport. The yard selects the service at startup.
import { createHash } from 'node:crypto';
import { evaluate } from './wood.mjs';
// User-1 projection is optional. A lone Store checkout keeps the non-envelope route.
let projectWoodSubmission = (body) => body;
let isEnvelope = () => false;
try {
  ({ projectWoodSubmission, isEnvelope } = await import('../../../user-1-main/04-home/envelope.mjs'));
} catch (error) {
  if (error?.code !== 'ERR_MODULE_NOT_FOUND') throw error;
}

import Store from '../adapters/store-one-adapter.mjs';
import { catalog, select } from '../../14-manufacturing-core/catalog.mjs';

export function checkWood(service) {
  const selectStock = service === 'select';
  const store = new Store({ selectStock });
  catalog(selectStock ? select.edition : 'base');
  const required = ['S1-SPF-2X4-96-001'];
  if (selectStock) required.push(select.pack.runtimeSku, ...select.boards.map(b => b.runtimeSku));
  for (const sku of required) {
    if (!store.catalog.items.some(i => i.sku === sku) || !store.stockDoc.stock[sku])
      throw Error('Incomplete modeled wood edition. Build the service artifact before enabling wood.');
  }
}

const digest = body => createHash('sha256').update(body).digest('hex');

function bounded(input) {
  const {definition, provenance} = input;
  const {jobId, revision} = definition.manifest;
  const d = definition.demand;
  if (typeof jobId !== 'string' ||
      !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(jobId) ||
      typeof revision !== 'string' || !/^r[1-9][0-9]{0,8}$/.test(revision) ||
      d.configurationId !== jobId || d.configurationVersion !== revision ||
      definition.requestId !== jobId + '-' + revision ||
      provenance.definitionHash !== digest(JSON.stringify(definition)) ||
      provenance.status !== 'Confirmed' || provenance.source !== 'User-1' ||
      Array.isArray(input) || Object.keys(input).length !== 3) return false;
  if (definition.requestType === 'USER_DEFINED_BOARD_V1')
    return Array.isArray(d.parts) && d.parts.length === 2;
  if (definition.requestType !== 'CUT_PACKAGE_V1' || !Array.isArray(d.cutPackages) ||
      d.cutPackages.length !== 3 || !Array.isArray(d.itemLines) || d.itemLines.length !== 1) return false;
  return d.cutPackages.every(g => Array.isArray(g.parts) && g.parts.length <= 5 &&
    g.parts.every(p => (p.spots?.length ?? 0) <= 5 && (p.edgeProfiles?.length ?? 0) <= 1)) &&
    d.cutPackages.flatMap(g => g.parts).length === 14;
}

export async function woodBudget(req, send, service) {
  let input;
  try {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 32768) return send(413);
      chunks.push(chunk);
    }
    const body = Buffer.concat(chunks);
    input = JSON.parse(body.toString());
    const projected = isEnvelope(input) ? projectWoodSubmission(input, input.focus || null) : null;
    if (projected) {
      input = projected;
    } else if (req.headers['x-wood-request'] !== digest(body) || !body.equals(Buffer.from(JSON.stringify(input))) || !bounded(input)) {
      return send(400);
    }
  } catch { return send(400); }
  const alcove = input?.definition?.requestType === 'CUT_PACKAGE_V1';
  const headerSelect = req.headers['x-select-profile'] === '1';
  const selectStock = service === 'select' || (alcove && service !== 'cut-only' && (headerSelect || process.env.SELECT_PROFILE === '1' || Boolean(process.env.SYSTEM_ROOT)));
  const answer = await evaluate(input, { selectStock, cutOnly: service === 'cut-only' && !selectStock });
  return send(200, answer);
}
