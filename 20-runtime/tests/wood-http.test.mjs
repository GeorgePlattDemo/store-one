import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { windowServer } from '../system/window-http.mjs';
import { checkWood } from '../system/wood-http.mjs';

const key = () => randomBytes(32).toString('hex');
const windows = key(), token = key();
const service = 'select';

test('wood access requires a distinct private credential and explicit Store policy', () => {
  assert.throws(() => windowServer(undefined,null,{token,service}));
  assert.throws(() => windowServer(undefined,windows,{token:windows,service}));
  assert.throws(() => windowServer(undefined,windows,{token,service:'unknown'}));
  checkWood('select');
  checkWood('cut-only');
});

test('private wood route defaults off and rejects malformed or oversized requests', async t => {
  for (const config of [null,{token,service}]) {
    const server = windowServer(undefined,windows,config).listen(0,'127.0.0.1');
    t.after(()=>server.close());
    await once(server,'listening');
    const url = 'http://127.0.0.1:'+server.address().port+'/v1/home-1/wood-budget';
    const headers = { Authorization:'Bearer '+token,'Content-Type':'application/json' };
    const post = (body,extra) => fetch(url,{method:'POST',body,headers:{...headers,...extra}});
    if (!config) {
      assert.equal((await post('{}')).status,404);
      continue;
    }
    assert.equal((await post('{}',{Origin:'https://home.example'})).status,403);
    assert.equal((await post('{}',{Authorization:'Bearer '+windows})).status,403);
    assert.equal((await post('{}',{'Content-Type':'text/plain'})).status,415);
    assert.equal((await post('x'.repeat(32769))).status,413);
    assert.equal((await post('{}')).status,400);
    assert.equal((await fetch(url,{headers})).status,405);
  }
});
