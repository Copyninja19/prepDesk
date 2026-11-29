import {revealTaskDetails} from './ui.mjs';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import candidate from '../dist/server/index.js';
import {bind, migrate, openDatabase} from './database.mjs';
import {entries, loadV8, mutation, tempDirectory, workspace} from './rollback-fixture.mjs';

const {chromium} = createRequire(import.meta.url)(process.env.PREP_DESK_PLAYWRIGHT || 'playwright-core');
const origin = 'https://rollback.test';

test('v8 resumes a legacy-shaped candidate draft and protects a draft older than a deletion', async t => {
  const v8 = await loadV8(tempDirectory(t));
  const sqlite = openDatabase(':memory:', true);
  const browser = await chromium.launch({
    executablePath: process.env.PREP_DESK_EDGE || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
  });
  try {
    migrate(sqlite);
    const DB = bind(sqlite);
    for (const deleted of [false, true]) {
      const actor = deleted ? 'bob' : 'alice';
      let worker = candidate;
      let offlineWrites = true;
      const initial = await workspace(candidate, DB, actor);
      const saved = await workspace(candidate, DB, actor, 'PUT', mutation(initial, entries('Existing task')));
      const context = await browser.newContext({acceptDownloads: true, serviceWorkers: 'block'});
      try {
        // The browser keeps its real origin storage across the switch. Every request is local to this test.
        await context.route('**/*', async route => {
          const request = route.request();
          const url = new URL(request.url());
          if (url.origin !== origin || (offlineWrites && request.method() === 'PUT')) return route.abort();
          const headers = new Headers(request.headers());
          headers.set('oai-authenticated-user-id', actor);
          const reply = await worker.fetch(new Request(url, {
            method: request.method(), headers, body: request.postDataBuffer()
          }), {DB});
          await route.fulfill({status: reply.status, headers: Object.fromEntries(reply.headers),
            body: Buffer.from(await reply.arrayBuffer())});
        });
        const page = await context.newPage();
        await page.goto(origin + '/#queue');
        await page.getByRole('button', {name: /Add task/i}).first().click();
        const title = 'Candidate pending ' + actor;
        await revealTaskDetails(page);await page.getByLabel('Topic or project').fill('Rollback');
        // This frozen release predates foundation/category extensions. Its
        // supported rollback boundary is legacy-shaped records only; the
        // extension-aware conservative fallback is verified separately.
        await page.locator('#fields [name=type]').selectOption('DSA');
        await page.getByLabel('Title', {exact: true}).fill(title);
        const failed = page.waitForEvent('requestfailed', request => request.method() === 'PUT');
        await page.getByRole('button', {name: 'Save', exact: true}).click();
        await failed;
        assert.deepEqual(await workspace(candidate, DB, actor), saved);
        let tombstone;
        if (deleted) tombstone = await workspace(candidate, DB, actor, 'DELETE', mutation(saved));
        worker = v8;
        offlineWrites = false;
        await page.reload();
        if (deleted) {
          await page.getByText(/This workspace was deleted/).waitFor();
          assert.equal(await page.getByRole('button', {name: 'Replace saved with my draft'}).count(), 0);
          const downloading = page.waitForEvent('download');
          await page.getByRole('button', {name: 'Download both versions'}).click();
          const download = await downloading;
          const exported = JSON.parse(await readFile(await download.path(), 'utf8'));
          assert.deepEqual(exported.base, saved.entries);
          assert.deepEqual(exported.saved, {});
          assert.ok(exported.draft['prep-desk-v1'].queue.some(item => item.title === title));
          assert.deepEqual(await workspace(v8, DB, actor), tombstone);
        } else {
          try{await page.getByText('Workspace saved.', {exact: true}).first().waitFor({timeout:10000})}catch(error){throw new Error('Rollback evidence: '+await page.locator('body').innerText(),{cause:error})}
          await page.getByText(title, {exact: true}).waitFor();
          const synced = await workspace(v8, DB, actor);
          assert.equal(synced.revision, saved.revision + 1);
          assert.ok(synced.entries['prep-desk-v1'].queue.some(item => item.title === title));
        }
      } finally { await context.close(); }
    }
  } finally { await browser.close(); sqlite.close(); }
});
