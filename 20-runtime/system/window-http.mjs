// Read-only Home-1 rehearsal. Separate credentials for synthetic window and wood requests.
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual as equal } from 'node:util';
import Adapter from '../adapters/specialty-manufacturer-adapter.mjs';
import { SystemStoreConsumer } from './store-consumer.mjs';

// User-1 projection is optional. A lone Store checkout keeps the non-envelope route.
let projectWindowJob = (body) => body;
let isEnvelope = () => false;
try {
  ({ projectWindowJob, isEnvelope } = await import('../../../user-1-main/04-home/envelope.mjs'));
} catch (error) {
  if (error?.code !== 'ERR_MODULE_NOT_FOUND') throw error;
}

const storeId = 'store-one-specialty-provia-sandbox';
const triple = 'PV-SB-OPT-TRIPLE';
const origin = 'http://127.0.0.1:8091';
const pins = ['catalogHash', 'stockHash', 'envelopeHash'];

function valid(job) {
  if (!job || !Array.isArray(job.units) || !job.units.length || job.units.length > 14 ||
      typeof job.revisionId !== 'string' || !/^r[1-9]\d{0,8}$/.test(job.revisionId)) return false;
  const ids = job.units.map(u => u?.openingId);
  if (new Set(ids).size !== ids.length ||
      ids.some(id => typeof id !== 'string' || !/^W-0(0[1-9]|1[0-4])$/.test(id))) return false;
  const units = ids.map(openingId => ({ openingId, unitId: openingId.replace('W-', 'U-') }));
  const targets = job.optionUnits?.[triple] ?? [];
  if (!Array.isArray(targets) || new Set(targets).size !== targets.length ||
      targets.some(id => !units.some(u => u.unitId === id))) return false;
  const basis = {};
  if (pins.some(k => Object.hasOwn(job, k))) {
    for (const k of pins) {
      if (typeof job[k] !== 'string' || !/^sha256:[a-f0-9]{64}$/.test(job[k])) return false;
      basis[k] = job[k];
    }
  }
  const services = ['STANDARD_INSTALL_WINDOW'];
  if (job.services?.length === 2) services.push('FIELD_MEASURE');
  return equal(job, {
    jobId: 'home-1-windows', revisionId: job.revisionId, purpose: 'budget',
    sku: 'PV-SB-WIN-DH-ENDURE', method: 'insert', qty: units.length, units,
    optionSkus: targets.length ? [triple] : [], optionUnits: targets.length ? { [triple]: targets } : {},
    services, ...basis,
  });
}

export async function quoteWindow(body, createAdapter = () => new Adapter()) {
  const job = isEnvelope(body) ? projectWindowJob(body) : body;
  if (!valid(job)) return null;
  const consumer = new SystemStoreConsumer().registerStore(storeId, createAdapter());
  return consumer.askOne(storeId, job);
}

export function windowServer(createAdapter = () => new Adapter(), token = null, wood = null) {
  if (wood && (!token || wood.token === token || !/^[a-f0-9]{64}$/.test(wood.token) ||
      !['select', 'cut-only'].includes(wood.service))) throw Error('Invalid wood service settings');
  if (token !== null && !/^[a-f0-9]{64}$/.test(token)) throw Error('Invalid service credential');
  return createServer(async (req, res) => {
    const send = (status, body) => {
      res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(body));
    };
    if (req.url === '/healthz' && req.method === 'GET') return send(200, { service: 'store-one' });
    if (wood && req.url === '/v1/home-1/wood-budget') {
      if (req.headers.origin !== undefined || req.headers.authorization !== 'Bearer ' + wood.token)
        return send(403);
      if (req.method !== 'POST') return send(405);
      if (req.headers['content-type'] !== 'application/json') return send(415);
      try {
        const { woodBudget } = await import('./wood-http.mjs');
        return await woodBudget(req, send, wood.service);
      } catch { return send(503, { status: 'UNRESOLVED', reason: 'Store evaluation unavailable' }); }
    }
    if (req.url !== '/v1/home-1/window-budget') return send(404);
    if (token !== null) {
      if (req.headers.authorization !== 'Bearer ' + token || req.headers.origin) return send(403);
    } else {
      if (req.headers.host !== '127.0.0.1:' + req.socket.localPort ||
          req.headers.origin !== origin) return send(403);
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Methods', 'POST');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      if (req.method === 'OPTIONS') return send(204);
    }
    if (req.method !== 'POST') return send(405);
    if (req.headers['content-type'] !== 'application/json') return send(415);
    let job;
    try {
      const chunks = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 65536) return send(413);
        chunks.push(chunk);
      }
      job = JSON.parse(Buffer.concat(chunks).toString());
      if (isEnvelope(job)) job = projectWindowJob(job);
      if (!valid(job)) return send(400);
    } catch {
      return send(400);
    }
    try {
      // Re-read Store facts on each request, including a revision after a field return.
      const consumer = new SystemStoreConsumer().registerStore(storeId, createAdapter());
      send(200, await consumer.askOne(storeId, job));
    } catch {
      send(503, { error: 'Store evaluation unavailable' });
    }
  });
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.env.PORT) {
    if (!process.env.WINDOW_TOKEN) throw Error('Missing service credential');
    new Adapter(); // Fail startup if the catalog or registry cannot load.
    const wood = process.env.WOOD_TOKEN ? { token: process.env.WOOD_TOKEN, service: process.env.WOOD_SERVICE } : null;
    if (wood) (await import('./wood-http.mjs')).checkWood(wood.service);
    windowServer(undefined, process.env.WINDOW_TOKEN, wood).listen(Number(process.env.PORT), '::');
  } else {
    windowServer().listen(8092, '127.0.0.1');
  }
}
