/**
 * tests/template-private-ignore.test.mjs
 *
 * Templates of your own stay out of the repository by its own .gitignore, not
 * by each clone's .git/info/exclude: templates/manifest.local.json and any
 * folder named templates/local-<name>/ are ignored, and the built-in templates
 * are not.
 *
 * Run: node --test tests/template-private-ignore.test.mjs
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
// Only the repository's own .gitignore counts: a clone's exclude file and the user's global ignore file are switched off.
const GIT = ['-c', 'core.excludesFile=/dev/null'];
const inGit = existsSync(join(ROOT, '.git')) && spawnSync('git', ['--version']).status === 0;

/** Whether the repository's .gitignore (not .git/info/exclude) ignores a path. */
function ignoredByRepo(path) {
    const r = spawnSync('git', [...GIT, 'check-ignore', '--no-index', '-v', path], {cwd: ROOT, encoding: 'utf8'});
    return r.status === 0 && r.stdout.startsWith('.gitignore:');
}

test('.gitignore keeps the local manifest and templates/local-* folders out of the repository',
    {skip: inGit ? false : 'not a Git checkout'}, () => {
        for (const path of ['templates/manifest.local.json', 'templates/local-mine/template.js', 'templates/local-mine/logo.svg']) {
            assert.ok(ignoredByRepo(path), `${path} is ignored by .gitignore`);
        }
    });

test('.gitignore does not ignore the built-in templates or the core manifest',
    {skip: inGit ? false : 'not a Git checkout'}, () => {
        for (const path of ['templates/manifest.core.json', 'templates/unbranded/template.js', 'templates/_shared/base.js']) {
            assert.ok(!ignoredByRepo(path), `${path} is not ignored`);
        }
    });
