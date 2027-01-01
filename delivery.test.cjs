const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const app = require('./server.cjs');
const {version} = require('./package.json');

test('health and persisted marker survive a restart', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'trial-'));
  const db = join(dir, 'data.sqlite');
  let server;
  t.after(async () => {
    if (server?.listening) await new Promise(resolve => server.close(resolve));
    rmSync(dir, {recursive:true,force:true});
  });
  async function start() {
    server = app(db).listen(0, '127.0.0.1');
    await once(server, 'listening');
    return 'http://127.0.0.1:' + server.address().port;
  }
  const url = await start();
  const health = await fetch(url + '/health');
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), {version, healthy:true});
  assert.deepEqual(await (await fetch(url)).json(), {version, marker:null});
  assert.equal((await fetch(url + '/marker',{method:'POST'})).status, 200);
  await new Promise(resolve => server.close(resolve));
  assert.deepEqual(await (await fetch(await start())).json(), {version, marker:'trial-140'});
});
