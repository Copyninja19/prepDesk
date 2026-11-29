import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync, mkdirSync, realpathSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {basename, dirname, join, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {sha256} from '../scripts/local-database.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const v8Digest = '9241ff9f96aaa16fa9373d29a554d77d65eee87880ec7451c82d5d765d116623';

export function tempDirectory(t) {
  const parent = realpathSync(tmpdir());
  const path = mkdtempSync(join(parent, 'prepdesk-rollback-'));
  t.after(() => {
    const owned = realpathSync(path);
    assert.equal(dirname(owned), parent);
    assert.match(basename(owned), /^prepdesk-rollback-/);
    rmSync(owned, {recursive: true});
  });
  return path;
}

export async function loadV8(directory) {
  const archive = resolve(process.env.PREP_DESK_V8_ARCHIVE ||
    join(root, '.sites-release/baseline-v8/prepdesk-v8-workspace.zip'));
  assert.equal(await sha256(archive), v8Digest, 'v8 source archive SHA-256 mismatch');
  const extracted = join(directory, 'v8-source');
  mkdirSync(extracted);
  if (process.platform === 'win32') execFileSync('tar.exe', ['-xf', archive, '-C', extracted]);
  else execFileSync('unzip', ['-q', archive, '-d', extracted]);
  execFileSync(process.execPath, ['scripts/build.mjs'], {cwd: extracted});
  return (await import(pathToFileURL(join(extracted, 'dist/server/index.js')))).default;
}

export function entries(title) {
  return {
    'prep-desk-v1': {
      stack: 'Node', goal: 5,
      queue: [{id: 'task-1', type: 'DSA', topic: 'Graphs', title, minutes: 10}],
      logs: [{id: 'log-1', type: 'Projects', topic: 'Practice', title: 'Review notes', minutes: 7,
        date: '2026-11-01', notes: 'Reviewed'}]
    },
    'prep-desk-college-diet-v1': {
      name: 'Fixture',
      subjects: [{id: 's1', title: 'Math', units: [{id: 'u1', title: 'Sets', done: true, notes: 'Done'}]}],
      exams: [{id: 'e1', subject: 's1', date: '2026-11-24', time: '09:00', location: 'Hall'}],
      meals: [{id: 'm1', group: 'Lunch', food: '1', title: 'Rice', serving: 'Cup', quantity: 1,
        date: '2026-11-01', nutrients: [200, 4, 40, 1]}]
    }
  };
}

export async function workspace(worker, DB, actor, method = 'GET', body, status = 200) {
  const origin = 'https://rollback.test';
  const response = await worker.fetch(new Request(origin + '/api/workspace', {
    method,
    headers: {'oai-authenticated-user-id': actor, Origin: origin, 'Content-Type': 'application/json'},
    body: body && JSON.stringify(body)
  }), {DB});
  assert.equal(response.status, status, method + ' ' + actor);
  return response.json();
}

export function mutation({scope, revision, generation}, entries) {
  return {scope, revision, generation, entries, mutation: crypto.randomUUID()};
}
