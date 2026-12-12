'use strict';
const assert = require('node:assert/strict');
globalThis.ZUG_NEW_ENGINE = {};
require('../new-engine/storage/audit-store');

async function main() {
  const store = globalThis.ZUG_NEW_ENGINE.auditStore;
  const id = 'control-center-test-task';
  await store.saveTask({ id, title: 'NE-003 integration test', done: false, createdAt: '2026-12-12T00:00:00.000Z' });
  const tasks = await store.getTasks();
  assert.equal(tasks.some(task => task.id === id && task.title === 'NE-003 integration test'), true);
  await store.saveTask({ id, title: 'NE-003 integration test', done: true });
  assert.equal((await store.getTasks()).find(task => task.id === id).done, true);
  await store.deleteTask(id);
  assert.equal((await store.getTasks()).some(task => task.id === id), false);
  process.stdout.write('Control Center task storage: 3 assertions passed.\n');
}

main().catch(error => { process.stderr.write(String(error.stack || error) + '\n'); process.exitCode = 1; });
