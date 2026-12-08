/**
 * tests/bench-folder-open.mjs
 *
 * Times Open folder in headless Chrome (tests/folder-open.bench.html) and prints
 * one JSON line per run. Not part of tests/run-all.mjs: it measures, it does not
 * pass or fail.
 *
 *   node tests/bench-folder-open.mjs [query]
 *   node tests/bench-folder-open.mjs 'files=500&dirs=6&depth=4&other=3&kb=4&runs=3'
 *
 * Each run opens folder A, polls it three times with nothing changed, redraws
 * the sidebar, then opens folder B while A is watched. Open fields (ms):
 * firstFeedbackMs, the click to the first sign of the folder in the sidebar;
 * readMs, the click to the first store write (walking the folder and reading
 * the files); storeMs, storing the docs; listedMs, the click to every file
 * listed; firstOpenMs, the click to the first file in the editor; worstGapMs,
 * the longest the page could not respond. Poll fields: pollMs, rewritten (docs
 * written back), sidebarRedraws.
 */
import {fileURLToPath} from 'node:url';
import {dirname, resolve} from 'node:path';
import {startStaticServer} from './lib/static-server.mjs';
import {runHeadless} from './run-headless.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const query = process.argv[2] || '';
const server = await startStaticServer(root);
try {
    const r = await runHeadless(`${server.origin}/tests/folder-open.bench.html?${query}`, {timeoutMs: 600000, callTimeoutMs: 30000});
    let detail = {};
    try { detail = JSON.parse(r.detail || '{}'); } catch (_e) { detail = {raw: r.detail}; }
    if (!r.ok) {
        console.error('bench failed:', r.title, r.detail);
        process.exitCode = 1;
    }
    console.log((detail.logs || [])[0] || '');
    for (const row of detail.results || []) console.log(JSON.stringify(row));
} finally {
    await server.close();
}
