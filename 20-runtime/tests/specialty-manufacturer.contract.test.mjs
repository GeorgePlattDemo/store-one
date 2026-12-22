#!/usr/bin/env node
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { SpecialtyManufacturerAdapter } from '../adapters/specialty-manufacturer-adapter.mjs';
import { assertStoreAnswer } from '../lib/assert-answer.mjs';

const adapter = new SpecialtyManufacturerAdapter();

describe('SpecialtyManufacturerAdapter (ProVia-language sandbox)', () => {
  it('exposes pins without live API', async () => {
    const pins = await adapter.getPins();
    assert.equal(pins.liveApi, false);
    assert.equal(pins.connectionId, 'provia-sandbox');
    assert.match(pins.catalogHash, /^sha256:/);
  });

  it('answers entry door with install services under MODELED prices', async () => {
    const answer = await adapter.evaluate({
      jobId: 'door-1',
      revisionId: 'r1',
      productFamily: 'entry_door',
      style: '6-panel',
      qty: 1,
      dealerAccessCode: 'DEMO-1',
      services: ['FIELD_MEASURE', 'STANDARD_INSTALL_DOOR'],
    });
    assertStoreAnswer(answer, { expectStatus: 'SUPPORTABLE' });
    assert.equal(answer.priceBasis, 'MODELED');
    assert.ok(answer.totalUsd > 1000);
    assert.doesNotMatch(JSON.stringify(answer), /DEMO-1|dealerAccessCode/i);
  });

  it('answers windows by series and style', async () => {
    const answer = await adapter.evaluate({
      jobId: 'win-1',
      revisionId: 'r1',
      productFamily: 'window',
      series: 'endure',
      style: 'double-hung',
      qty: 2,
      optionSkus: ['PV-SB-OPT-TRIPLE'],
      services: ['STANDARD_INSTALL_WINDOW'],
    });
    assertStoreAnswer(answer, { expectStatus: 'SUPPORTABLE' });
    assert.ok(answer.lines.some((l) => l.sku === 'PV-SB-WIN-DH-ENDURE'));
    assert.ok(answer.lines.some((l) => l.sku === 'PV-SB-OPT-TRIPLE'));
  });

  it('refuses unknown product family', async () => {
    const answer = await adapter.evaluate({
      jobId: 'x',
      revisionId: 'r1',
      productFamily: 'garage_door',
      qty: 1,
    });
    assertStoreAnswer(answer, { expectStatus: 'REFUSED' });
    assert.equal(answer.refuseCode, 'PRODUCT_FAMILY_UNKNOWN');
  });

  it('returns UNRESOLVED for OEM config review service', async () => {
    const answer = await adapter.evaluate({
      jobId: 'x',
      revisionId: 'r1',
      productFamily: 'entry_door',
      style: '6-panel',
      services: ['OEM_CONFIG_REVIEW'],
    });
    assertStoreAnswer(answer, { expectStatus: 'UNRESOLVED' });
    assert.equal(answer.refuseCode, 'SERVICE_REQUIRES_REVIEW');
  });
});
