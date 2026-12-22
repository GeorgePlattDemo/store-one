#!/usr/bin/env node
/**
 * Demonstration: one homeowner package with specialty (door/window) + wood (kit).
 * Answers stay independent — System would attribute, not merge.
 */
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SystemStoreConsumer, presentAttributedAnswers } from '../system/store-consumer.mjs';
import { StoreOneAdapter } from '../adapters/store-one-adapter.mjs';
import { SpecialtyManufacturerAdapter } from '../adapters/specialty-manufacturer-adapter.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');

const system = new SystemStoreConsumer()
  .registerStore('store-one-wood', new StoreOneAdapter({ dataDir: join(root, 'data') }))
  .registerStore('store-one-specialty-provia-sandbox', new SpecialtyManufacturerAdapter());

const woodJob = {
  jobId: 'pkg-picnic-legs',
  revisionId: 'r1',
  materialFamily: 'pine',
  grade: 'select',
  nominal: '1x6',
  lengthIn: 96,
  qty: 4,
  services: ['COURTESY_ROUGH_CUT'],
};

const doorJob = {
  jobId: 'pkg-front-entry',
  revisionId: 'r1',
  productFamily: 'entry_door',
  series: 'legacy',
  style: '6-panel',
  qty: 1,
  dealerAccessCode: 'DEMO-DAC-0000',
  optionSkus: ['PV-SB-OPT-FINISH-FACTORY', 'PV-SB-OPT-HARDWARE-UP'],
  services: ['FIELD_MEASURE', 'DELIVERY', 'REMOVE_DISPOSE_DOOR', 'STANDARD_INSTALL_DOOR', 'TRIM_PACKAGE'],
};

const windowJob = {
  jobId: 'pkg-kitchen-window',
  revisionId: 'r1',
  productFamily: 'window',
  series: 'endure',
  style: 'double-hung',
  qty: 2,
  optionSkus: ['PV-SB-OPT-TRIPLE'],
  services: ['FIELD_MEASURE_PER_OPENING', 'STANDARD_INSTALL_WINDOW', 'WINDOW_DISPOSAL', 'DELIVERY'],
};

const wood = await system.askOne('store-one-wood', woodJob);
const door = await system.askOne('store-one-specialty-provia-sandbox', doorJob);
const windows = await system.askOne('store-one-specialty-provia-sandbox', windowJob);

const presentation = presentAttributedAnswers([wood, door, windows]);

console.log(
  JSON.stringify(
    {
      packageNote:
        'Same Store One business can answer wood and specialty paths. Totals are not merged.',
      jobs: { woodJob, doorJob, windowJob },
      presentation,
      lineTotals: {
        wood: wood.answer.totalUsd,
        door: door.answer.totalUsd,
        windows: windows.answer.totalUsd,
      },
    },
    null,
    2
  )
);
