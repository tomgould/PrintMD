/**
 * tests/skill-script.test.mjs
 *
 * The printmd skill script runs as a program when started through a symlink (the skill is installed as one),
 * not only through its real path. With no arguments it prints its usage and exits 2; a silent exit 0 means
 * the "am I the main module" check failed. No API is needed.
 * Run: node --test tests/skill-script.test.mjs
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync, rmSync, symlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const real = join(dirname(fileURLToPath(import.meta.url)), '..', 'skills', 'printmd', 'scripts', 'printmd.mjs');

function run(path) {
    return spawnSync(process.execPath, [path], {encoding: 'utf8', timeout: 15000});
}

test('the real path prints its usage and exits 2', () => {
    const r = run(real);
    assert.equal(r.status, 2);
    assert.match(r.stderr, /Usage: printmd\.mjs/);
});

test('a symlinked path behaves the same as the real path', () => {
    const dir = mkdtempSync(join(tmpdir(), 'printmd-link-'));
    try {
        const link = join(dir, 'printmd.mjs');
        symlinkSync(real, link);
        const r = run(link);
        assert.equal(r.status, 2);
        assert.match(r.stderr, /Usage: printmd\.mjs/);
    } finally {
        rmSync(dir, {recursive: true, force: true});
    }
});
