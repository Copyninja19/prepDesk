import assert from 'node:assert/strict';
import {existsSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {test} from 'node:test';
import candidate from '../dist/server/index.js';
import {localDatabase, sha256} from '../scripts/local-database.mjs';
import {bind, migrate, openDatabase} from './database.mjs';
import {entries, loadV8, mutation, tempDirectory, workspace} from './rollback-fixture.mjs';

const rows = db => db.prepare('SELECT * FROM workspace ORDER BY user_id').all();

test('a pre-0001 backup restores the original schema and row after a migrated copy receives edits', async t => {
  const dir = tempDirectory(t);
  const live = join(dir, 'live.sqlite');
  const snapshot = join(dir, 'before-migration.sqlite');
  const recovered = join(dir, 'recovered.sqlite');
  const source = openDatabase(live, true);
  try {
    source.prepare('INSERT INTO workspace VALUES (?, ?, ?)').run('alice', 8, JSON.stringify(entries('Legacy')));
    const original = rows(source);
    const backup = await localDatabase(['backup', live, snapshot]);
    assert.equal(backup.schema, '0000');
    assert.equal(backup.rows, 1);
    migrate(source);
    const db = bind(source);
    const migrated = await workspace(candidate, db, 'alice');
    assert.equal(migrated.generation, 0);
    assert.equal(migrated.revision, 8);
    assert.deepEqual(migrated.entries, entries('Legacy'));
    const saved = await workspace(candidate, db, 'alice', 'PUT', mutation(migrated, entries('Migrated')));
    assert.equal(saved.revision, 9);
    const restored = await localDatabase(['restore', snapshot, recovered, backup.sha256]);
    assert.equal(restored.schema, '0000');
    assert.equal(restored.sha256, backup.sha256);
    const copy = new DatabaseSync(recovered, {readOnly: true});
    try { assert.deepEqual(rows(copy), original); } finally { copy.close(); }
    assert.deepEqual((await workspace(candidate, db, 'alice')).entries, entries('Migrated'));
  } finally { source.close(); }
});

test('v8 reads and updates candidate WAL snapshots while preserving deletion generations and replay', async t => {
  const dir = tempDirectory(t);
  const v8 = await loadV8(dir);
  const live = join(dir, 'live.sqlite');
  const snapshot = join(dir, 'candidate.sqlite');
  const recovered = join(dir, 'recovered.sqlite');
  const source = openDatabase(live, true);
  try {
    migrate(source);
    source.exec('PRAGMA journal_mode=WAL; PRAGMA wal_autocheckpoint=0');
    const db = bind(source);
    const first = await workspace(candidate, db, 'alice');
    const save = mutation(first, entries('Candidate write'));
    const saved = await workspace(candidate, db, 'alice', 'PUT', save);
    const bob = await workspace(candidate, db, 'bob');
    const preDelete = await workspace(candidate, db, 'bob', 'PUT', mutation(bob, entries('Deleted')));
    const deletion = mutation(preDelete);
    const tombstone = await workspace(candidate, db, 'bob', 'DELETE', deletion);
    assert.equal(tombstone.generation, 1);
    const before = rows(source);
    assert.ok(existsSync(live + '-wal'));
    const backup = await localDatabase(['backup', live, snapshot]);
    assert.equal(backup.schema, '0001');
    assert.equal(backup.rows, 2);
    assert.equal(backup.integrity, 'ok');
    const later = await workspace(candidate, db, 'alice', 'PUT', mutation(saved, entries('Later write')));
    await localDatabase(['restore', snapshot, recovered, backup.sha256]);

    const copy = new DatabaseSync(recovered);
    try {
      assert.deepEqual(rows(copy), before);
      const oldDB = bind(copy);
      assert.deepEqual(await workspace(v8, oldDB, 'alice'), saved);
      assert.deepEqual(await workspace(v8, oldDB, 'alice', 'PUT', save), saved);
      assert.deepEqual(await workspace(v8, oldDB, 'bob'), tombstone);
      assert.deepEqual(await workspace(v8, oldDB, 'bob', 'DELETE', deletion), tombstone);
      assert.deepEqual(await workspace(v8, oldDB, 'bob', 'PUT',
        mutation(preDelete, entries('Stale device')), 409), tombstone);
      const edited = await workspace(v8, oldDB, 'alice', 'PUT', mutation(saved, entries('v8 write')));
      assert.equal(edited.revision, saved.revision + 1);
      assert.deepEqual(await workspace(candidate, oldDB, 'alice'), edited);
      assert.deepEqual(await workspace(v8, oldDB, 'bob'), tombstone);
    } finally { copy.close(); }
    assert.deepEqual(await workspace(candidate, db, 'alice'), later);
    assert.equal(await sha256(snapshot), backup.sha256);
  } finally { source.close(); }
});

test('the local tool refuses overwrites, mismatched checksums, orphan sidecars and missing sources', async t => {
  const dir = tempDirectory(t);
  const live = join(dir, 'live.sqlite');
  openDatabase(live, true).close();
  const backup = join(dir, 'snapshot.sqlite');
  const recovered = join(dir, 'unused.sqlite');
  const info = await localDatabase(['backup', live, backup]);
  await assert.rejects(localDatabase(['backup', live, backup]), /fresh destination/);
  await assert.rejects(localDatabase(['restore', backup, live, info.sha256]), /fresh destination/);
  await assert.rejects(localDatabase(['restore', backup, recovered, '0'.repeat(64)]), /SHA-256 mismatch/);
  assert.ok(!existsSync(recovered));
  const missing = join(dir, 'missing.sqlite');
  await assert.rejects(localDatabase(['backup', missing, recovered]));
  assert.ok(!existsSync(missing));
  writeFileSync(recovered + '-wal', 'existing');
  await assert.rejects(localDatabase(['restore', backup, recovered, info.sha256]), /fresh destination/);
  assert.ok(!existsSync(recovered));
  assert.equal(await sha256(backup), info.sha256);
});
