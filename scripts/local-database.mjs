import {createHash} from 'node:crypto';
import {constants, createReadStream, existsSync, lstatSync} from 'node:fs';
import {copyFile, link, mkdtemp, rm, rmdir} from 'node:fs/promises';
import {dirname, join, resolve} from 'node:path';
import {DatabaseSync, backup} from 'node:sqlite';
import {pathToFileURL} from 'node:url';

const sidecars = ['-wal', '-shm', '-journal'];

export async function sha256(file) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest('hex');
}

export function checkDatabase(file) {
  const db = new DatabaseSync(file, {readOnly: true});
  try {
    const results = db.prepare('PRAGMA integrity_check').all();
    if (results.length !== 1 || results[0].integrity_check !== 'ok') {
      throw new Error('SQLite integrity check failed');
    }
    if (db.prepare('PRAGMA foreign_key_check').get()) throw new Error('Foreign key check failed');
    const columns = db.prepare('PRAGMA table_info(workspace)').all().map(row => row.name).sort().join(',');
    let schema;
    if (columns === 'payload,revision,user_id') schema = '0000';
    else if (columns === 'generation,mutation,payload,revision,user_id') schema = '0001';
    else throw new Error('Unrecognized Prep Desk workspace schema');
    const {rows} = db.prepare('SELECT count(*) AS rows FROM workspace').get();
    return {integrity: 'ok', schema, rows};
  } finally {
    db.close();
  }
}

function assertUnused(file) {
  for (const suffix of ['', ...sidecars]) {
    if (lstatSync(file + suffix, {throwIfNoEntry: false})) {
      throw new Error('Choose a fresh destination with no SQLite file or sidecars');
    }
  }
}

async function writeDatabase(command, source, destination, expectedHash) {
  const target = resolve(destination);
  assertUnused(target);
  const directory = await mkdtemp(join(dirname(target), '.prepdesk-snapshot-'));
  const stage = join(directory, 'snapshot.sqlite');
  try {
    if (command === 'backup') {
      const db = new DatabaseSync(source, {readOnly: true});
      try {
        await backup(db, stage);
      } finally {
        db.close();
      }
      // The handoff file must open independently of any WAL or shared-memory files.
      const snapshot = new DatabaseSync(stage);
      try {
        const mode = snapshot.prepare('PRAGMA journal_mode=DELETE').get();
        if (mode.journal_mode !== 'delete') throw new Error('Could not finalize the SQLite snapshot');
      } finally {
        snapshot.close();
      }
    } else {
      if (sidecars.some(suffix => existsSync(source + suffix))) {
        throw new Error('Restore requires a standalone snapshot produced by backup');
      }
      await copyFile(source, stage, constants.COPYFILE_EXCL);
    }
    const digest = await sha256(stage);
    if (command === 'restore' && digest !== expectedHash.toLowerCase()) {
      throw new Error('SQLite snapshot SHA-256 mismatch');
    }
    const info = checkDatabase(stage);
    assertUnused(target);
    // A hard link publishes the complete file atomically and refuses an existing name.
    await link(stage, target);
    return {...info, file: target, sha256: digest};
  } finally {
    for (const suffix of ['', ...sidecars]) await rm(stage + suffix, {force: true});
    await rmdir(directory);
  }
}

export async function localDatabase([command, ...args]) {
  if (command === 'check' && args.length === 1) return checkDatabase(args[0]);
  if (command === 'backup' && args.length === 2) return writeDatabase(command, ...args);
  if (command === 'restore' && args.length === 3 && /^[\da-f]{64}$/i.test(args[2])) {
    return writeDatabase(command, ...args);
  }
  throw new Error('Usage: local-database.mjs check FILE | backup SOURCE NEW_FILE | restore SNAPSHOT NEW_FILE SHA256');
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    console.log(JSON.stringify(await localDatabase(process.argv.slice(2)), null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
