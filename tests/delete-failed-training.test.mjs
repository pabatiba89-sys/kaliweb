import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../src/main.jsx', import.meta.url), 'utf8');
const handler = source.slice(source.indexOf('  const confirmDeleteAsset ='), source.indexOf('  return (\n    <', source.indexOf('  const confirmDeleteAsset =')));
function run(type, recordId, status = 'failed', ok = true) {
  const events = [];
  const target = { type, asset: { status: { key: status }, recordId, id: 'upstream', speakerId: 'speaker' } };
  const invoke = new Function('deleteTarget','actionBusy','setActionBusy','setActionMessage','apiFetch','getResultMessage','onRefresh','setDeleteTarget',
    handler + '\nreturn confirmDeleteAsset();');
  return invoke(target, false, () => {}, msg => msg && events.push(msg),
    async (path, options) => { events.push([path, options.method, options.body]); return { ok }; },
    () => 'denied', () => events.push('refresh'), () => events.push('close')).then(() => events);
}
for (const type of ['human', 'voice']) {
  test(type + ' deletes only the local failed record', async () => {
    assert.deepEqual(await run(type, '123'), [
      ['/api/aihuman/delete-failed', 'POST', { type, id: 123 }], 'refresh', 'close',
    ]);
  });
}
test('invalid records do not send a request', async () => {
  for (const id of [undefined, '', 'task-44', 0, -1, 2147483648]) assert.deepEqual(await run('voice', id), ['删除失败']);
  assert.deepEqual(await run('human', 1, 'success'), ['删除失败']);
});
test('business errors keep the dialog open', async () => {
  assert.deepEqual((await run('voice', 42, 'failed', false)).slice(1), ['denied']);
});
