// Optional. Not part of the default yard run. A skip is not a pass.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { launch, release } from '../36-api/server.mjs';
import { client } from '../25-network/client.mjs';
import { read } from '../22-data-model/domain.mjs';

const home = read('../21-interoperability/store.json');
const root = fileURLToPath(new URL('..', import.meta.url));

test('separate Node client uses System session and manifest', { skip: !process.env.SYSTEM_ROOT }, async (t) => {
  const a = await launch(home, ':memory:');
  t.after(() => a.close());
  const { stdout } = await promisify(execFile)(process.execPath, ['25-network/system-bridge.mjs'], {
    cwd: root,
    env: {
      ...process.env,
      YARD_URL: a.base,
      YARD_NODE: home.location,
      YARD_TOKEN: a.keys.system,
      YARD_RELEASE: release,
    },
  });
  assert.equal(JSON.parse(stdout).totalCents, 1431);
});
