import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

const rpc = (lines: object[]) => {
  const r = spawnSync(process.execPath, ['--import', 'tsx', 'src/index.ts'], {
    input: lines.map((l) => JSON.stringify(l)).join('\n') + '\n',
    encoding: 'utf8',
    env: { ...process.env, HUMANITZER_API_KEY: 'hz_live_test' },
  });
  return r.stdout.trim().split('\n').filter(Boolean).map((l) => JSON.parse(l));
};

test('initialize, tools/list and unknown method', () => {
  const [init, list, missing] = rpc([
    { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18' } },
    { jsonrpc: '2.0', method: 'notifications/initialized' },
    { jsonrpc: '2.0', id: 2, method: 'tools/list' },
    { jsonrpc: '2.0', id: 3, method: 'nope' },
  ]);
  assert.equal(init.result.protocolVersion, '2025-06-18');
  assert.deepEqual(list.result.tools.map((t: { name: string }) => t.name), ['humanize', 'detect', 'history']);
  assert.equal(missing.error.code, -32601);
});

test('requires HUMANITZER_API_KEY', () => {
  const r = spawnSync(process.execPath, ['--import', 'tsx', 'src/index.ts'], {
    encoding: 'utf8', input: '', env: { ...process.env, HUMANITZER_API_KEY: '' },
  });
  assert.equal(r.status, 1);
});
